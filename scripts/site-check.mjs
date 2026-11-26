import assert from 'node:assert/strict'
import { mkdir, readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright-core'

const origin = 'http://127.0.0.1:5289'
const output = 'shots/site'
const remakeOnly = process.argv.includes('--remake')
await mkdir(output, {recursive:true})
const report = []
const errors = []

async function verifyReferences(page, prompt) {
  const template = prompt.match(/https:\/\/vibeville\.ynot\.games\/remake\/refs\/<[^>]+>\.jpg/)?.[0]
  assert(template, 'Expected the frame URL template in the prompt')
  const names = prompt.match(/(?:saffron|tern)_t\d{2}/g)
  const files = names.map(name => name + '.jpg').sort()
  assert.equal(new Set(files).size, 16)
  assert.deepEqual(files, (await readdir('dist/remake/refs')).sort())
  for (const name of names) {
    const {pathname} = new URL(template.replace(/<[^>]+>/, name))
    const response = await page.request.get(origin + pathname)
    assert.equal(response.status(), 200)
    assert.deepEqual(await response.body(), await readFile('public' + pathname))
  }
}

async function verifyGuide(page, lang) {
  const prompt = await readFile('remake-kit/oneshot.' + lang + '.md', 'utf8')
  const concept = await readFile('remake-kit/image-prompt.' + lang + '.md', 'utf8')
  assert.equal(await page.locator('#prompt').textContent(), prompt)
  assert.equal(await page.locator('#concept').textContent(), concept)
  const scrolls = () => page.locator('#prompt').evaluate(el => el.clientHeight < el.scrollHeight)
  assert(await scrolls())
  await page.click('#expand')
  assert.equal(await scrolls(), false)
  await page.click('#expand')
  await verifyReferences(page, prompt)

  async function clickAndRead(id, types) {
    await page.click(id)
    const status = page.locator('#toast')
    await status.waitFor({state:'visible'})
    assert.equal(await status.textContent(), lang === 'en' ? 'Copied to clipboard' : '已复制到剪贴板')
    const actual = await page.evaluate(async () => (await navigator.clipboard.read()).map(item => [...item.types].sort()))
    assert.deepEqual(actual, [types.sort()])
  }

  await clickAndRead('#copy-concept', ['text/plain'])
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), concept)
  await clickAndRead('#all', ['text/plain', 'image/png', 'text/html'])
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), prompt)
  const checkImage = async (mixed) => page.evaluate(async mixed => {
    const [item] = await navigator.clipboard.read()
    const png = await item.getType('image/png')
    const original = await (await fetch('/remake/reference-grid.png')).blob()
    // Chrome can re-encode the clipboard PNG. Compare the decoded pixels.
    async function pixels(blob) {
      const image = await createImageBitmap(blob)
      const canvas = new OffscreenCanvas(image.width, image.height)
      const ctx = canvas.getContext('2d')
      ctx.drawImage(image, 0, 0)
      image.close()
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
      const digest = await crypto.subtle.digest('SHA-256', data)
      return [canvas.width, canvas.height, ...new Uint8Array(digest)].join()
    }
    const expected = await pixels(original)
    if (await pixels(png) !== expected) return false
    if (!mixed) return true
    const html = await (await item.getType('text/html')).text()
    const doc = new DOMParser().parseFromString(html, 'text/html')
    const src = doc.querySelector('img')?.getAttribute('src')
    if (!src?.startsWith('data:image/png;base64,') ||
        doc.querySelector('pre')?.textContent !== document.querySelector('#prompt').textContent) return false
    return await pixels(await (await fetch(src)).blob()) === expected
  }, mixed)
  assert(await checkImage(true), 'Rich HTML or mixed clipboard image differs from source')
  await clickAndRead('#copy-grid', ['image/png'])
  assert(await checkImage(false), 'Image-only copy differs from source')
  await clickAndRead('#copy-prompt', ['text/plain'])
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), prompt)
  console.log(lang, 'exact prompt text, mixed clipboard, standalone image and text, concept prompt and 16 frames passed')
}

for (const directory of ['public/remake', 'dist/remake']) {
  const files = await readdir(directory)
  for (const stale of ['compare','thumbs','harbor.webp','vibeville-kit.zip']) assert(!files.includes(stale))
}

const browser = await chromium.launch({channel:'chrome',headless:true, args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
try {
  for (const mobile of [false,true]) {
    const viewport = mobile ? {width:390,height:844} : {width:1440,height:900}
    const device = mobile ? 'mobile' : 'desktop'
    const ctx = await browser.newContext({viewport,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1})
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin })
    const page = await ctx.newPage()
    const network = await ctx.newCDPSession(page)
    await network.send('Network.enable')
    await network.send('Network.setCacheDisabled',{cacheDisabled:true})
    page.on('pageerror', e => errors.push(e.message))
    page.on('response', r => {if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())})
    for (const pageName of (remakeOnly ? ['remake'] : ['game','remake'])) {
      const base = pageName === 'game' ? '/' : '/remake/'
      for (const lang of ['zh','en']) {
        const path = base + (lang === 'en' ? 'en/' : '')
        // Exercise each static entry as a first-time visitor.
        if (page.url().startsWith(origin)) await page.evaluate(() => localStorage.clear())
        await page.goto(origin + path,{waitUntil:'networkidle'})
        assert.equal(await page.locator('html').getAttribute('lang'), lang)
        if (pageName === 'game') {
          await page.waitForFunction(() => window.__VIBEVILLE__?.health().renderedFrames >= 6)
          const hint = await page.locator('.hints').textContent()
          assert.equal(hint.includes('WASD'), !mobile)
          if (mobile) assert.match(hint, /双指|Pinch/)
          await page.evaluate(() => window.__VIBEVILLE__.freeze(true,2.4))
        } else {
          const bytes = await page.evaluate(() => [...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')].reduce((n,e) => n+e.decodedBodySize,0))
          assert(bytes > 0 && bytes < 3_000_000, 'First viewport ' + bytes)
          report.push({device,lang,firstViewportBytes:bytes})
          await page.locator('figure img').evaluate(img => img.decode())
          assert.equal(await page.evaluate(() => performance.getEntriesByName(location.origin + '/remake/reference-grid.png').length), 0)
          const html = await (await page.request.get(origin + path)).text()
          assert(html.includes('property="og:image" content="https://vibeville.ynot.games/remake/share-' + lang + '.jpg"'))
          assert(html.includes('name="twitter:card" content="summary_large_image"'))
        }
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
        await page.screenshot({path:join(output,pageName+'-'+lang+'-'+device+'.jpg'),type:'jpeg',quality:91,fullPage:pageName === 'remake'})
        if (pageName === 'remake') await verifyGuide(page,lang)
      }
    }
    await page.click('[data-lang="zh"]')
    assert.equal(await page.locator('html').getAttribute('lang'),'zh')
    await page.click('[data-lang="en"]')
    await page.goto(origin+'/remake/')
    assert.equal(await page.locator('html').getAttribute('lang'),'en')
    await page.goto(origin+'/remake/en/?lang=zh')
    assert.equal(await page.locator('html').getAttribute('lang'),'zh')
    if (mobile) {
      await page.evaluate(() => Object.defineProperty(navigator,'clipboard',{value:undefined}))
      await page.click('#all')
      await page.waitForFunction(() => document.querySelector('#toast').textContent.includes('复制失败'))
    }
    if (mobile && !remakeOnly) {
      // Pace this isolated page at ~30 fps while leaving the render pipeline intact.
      await page.addInitScript(() => {
        const raf = window.requestAnimationFrame.bind(window)
        window.requestAnimationFrame = cb => raf(() => raf(cb))
      })
      await page.goto(origin + '/')
      await page.waitForFunction(() => window.__VIBEVILLE__?.health().renderedFrames >= 4)
      const before = await page.evaluate(() => window.__VIBEVILLE__.stats())
      assert.equal(before.reducedQuality,false)
      await page.waitForFunction(() => window.__VIBEVILLE__.stats().reducedQuality, null, {timeout:12000})
      const after = await page.evaluate(() => window.__VIBEVILLE__.stats())
      assert(after.resolution[0] < before.resolution[0])
      console.log('Paced slow-device check',before.resolution,'to',after.resolution)
    }
    await ctx.close()
  }
  assert.deepEqual(errors, [])
  console.log(report)
} finally {
  await browser.close()
}
