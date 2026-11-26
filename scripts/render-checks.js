// Shared by the Playwright runner and the in-browser capture page.
export function checkHealth(health) {
  if (health.contextLost || health.contextLossCount > 0) {
    throw Error('WebGL context lost (' + health.contextLossCount + ' events)')
  }
  if (health.zeroDrawFrames > 0) throw Error('A render completed with zero draw calls')
}

export function checkSample(stats, { hardware = true, performanceRun = false } = {}) {
  checkHealth(stats)
  if (!(stats.renderedFrames > 0 && stats.calls > 0 && stats.triangles > 0) || stats.callsRange[0] === 0) {
    throw Error('Empty render: ' + stats.calls + ' calls, ' + stats.triangles + ' triangles')
  }
  if (hardware && (!stats.renderer || /swiftshader|llvmpipe|software|unknown/i.test(stats.renderer))) {
    throw Error('Hardware WebGL required: ' + stats.renderer)
  }
  if (performanceRun) {
    if (stats.reducedQuality) throw Error('Adaptive quality engaged on the target GPU')
    if (!/metal/i.test(stats.renderer)) throw Error('Metal required: ' + stats.renderer)
    if (stats.resolution.join('x') !== '1920x1080') throw Error('Expected native 1920 × 1080')
    if (stats.sampleFrames !== 180) throw Error('Incomplete frame-time window')
    if (!(stats.fps >= 58 && stats.p95Ms <= 17.5)) {
      throw Error('Frame budget exceeded: ' + stats.fps.toFixed(2) + ' fps, p95 ' + stats.p95Ms.toFixed(2) + ' ms')
    }
  }
}

export function waitForDraws(win, count) {
  const api = win.__VIBEVILLE__
  const initial = api.health()
  checkHealth(initial)
  return new Promise((resolve, reject) => {
    let ticket
    const timeout = setTimeout(() => {
      win.cancelAnimationFrame(ticket)
      reject(Error('Timed out waiting for ' + count + ' rendered frames'))
    }, 60000)
    function tick() {
      try {
        const health = api.health()
        checkHealth(health)
        if (health.renderedFrames - initial.renderedFrames < count) {
          ticket = win.requestAnimationFrame(tick)
          return
        }
        clearTimeout(timeout)
        resolve()
      } catch (error) {
        clearTimeout(timeout)
        reject(error)
      }
    }
    ticket = win.requestAnimationFrame(tick)
  })
}

// Warm all six village/lighting pairs. Compare against the entire warmed cache,
// including the inactive village and shared reflection, shadow and paint textures.
export async function soakWorlds(win) {
  const api = win.__VIBEVILLE__
  const samples = []
  const lighting = ['day', 'dusk', 'night']
  api.freeze(false)
  for (let i = 0; i < 36; i++) {
    const scene = i % 2 === 0 ? 'tern' : 'saffron'
    const time = lighting[i % lighting.length]
    api.setScene(scene)
    api.setTime(time)
    await waitForDraws(win, 12)
    const stats = api.stats()
    checkSample(stats)
    if (stats.scene !== scene || stats.time !== time) throw Error('Soak switch did not take effect')
    const {geometries, textures} = stats.memory
    samples.push({scene, time, geometries, textures, programs: stats.programs, renderedFrames: stats.renderedFrames})
    if (i >= 6) {
      const warm = samples[5]
      if (geometries !== warm.geometries || textures !== warm.textures) {
        throw Error('Resource counts changed after warm-up at switch ' + (i - 5) + ': ' + JSON.stringify(samples[i]) +
          ', expected ' + warm.geometries + ' geometries and ' + warm.textures + ' textures')
      }
    }
  }
  return {renderer: api.stats().renderer, warmup: samples.slice(0, 6), switches: samples.slice(6), ...api.health()}
}
