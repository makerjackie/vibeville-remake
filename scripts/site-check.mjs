import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, readdir, rm, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as pause } from 'node:timers/promises'
import { chromium } from 'playwright-core'

const origin = 'http://127.0.0.1:5289'
const output = 'shots/site'
const files = ['01-brief.md','02-round2.md','03-round3.md','04-no-video-template.md']
await mkdir('.codex-run',{recursive:true})
const temp = await mkdtemp('.codex-run/site-check-')
await mkdir(output, {recursive:true})
const report = []
const errors = []

async function verifyZip(download) {
  assert.equal(download.suggestedFilename(), 'vibeville-kit.zip')
  const archive = join(temp, 'download.zip')
  await download.saveAs(archive)
  execFileSync('unzip', ['-qo', archive, '-d', temp])
  const expected = new Map([['README.md','remake-kit/README.md'], ['BRIEF.md','remake-kit/zh/01-brief.md']])
  for (const lang of ['zh','en']) {
    for (const file of ['00-workflow.md', ...files]) {
      expected.set(lang + '/' + (file === files[0] ? 'BRIEF.md' : file), 'remake-kit/' + lang + '/' + file)
    }
  }
  for (const file of (await readdir('refs')).filter(f => f.endsWith('.jpg'))) expected.set('refs/' + file, 'refs/' + file)
  assert.equal(expected.size, 28)
  for (const [path, source] of expected) assert.deepEqual(await readFile(join(temp,path)), await readFile(source))
  assert.deepEqual(execFileSync('unzip',['-Z1',archive],{encoding:'utf8'}).trim().split('\n').sort(), [...expected.keys()].sort())
}

async function waitClipboard(page, predicate, expected) {
  const end = Date.now() + 15000
  do {
    if (await page.evaluate(predicate, expected)) return
    await pause(80)
  } while (Date.now() < end)
  throw Error('Clipboard did not update: ' + await page.locator('#toast').textContent())
}

async function verifyKit(page, lang) {
  assert.equal(await page.locator('[data-image]').count(), 16)
  assert.equal(await page.locator('.thumb .tag').count(), 4)
  const tabs = page.getByRole('tab')
  for (const [i, file] of files.entries()) {
    await tabs.nth(i).click()
    await page.locator('#copy-prompt').focus()
    await page.keyboard.press('Enter')
    const source = await readFile('remake-kit/' + lang + '/' + file, 'utf8')
    await waitClipboard(page, async expected => await navigator.clipboard.readText() === expected, source)
    assert.equal(await page.locator('#prompt').textContent(), source)
  }
  await page.click('[data-image="tern_t04"]')
  const readImage = async () => {
    const [item] = await navigator.clipboard.read()
    const img = await createImageBitmap(await item.getType('image/png'))
    return {types:item.types, width:img.width, height:img.height}
  }
  await waitClipboard(page, async () => (await navigator.clipboard.read())[0].types.includes('image/png'))
  const single = await page.evaluate(readImage)
  assert.deepEqual([single.width,single.height], [1728,988])
  await page.click('#all')
  await waitClipboard(page, async () => (await navigator.clipboard.read())[0].types.includes('text/html'))
  const sheet = await page.evaluate(readImage)
  assert.deepEqual([...sheet.types].sort(), ['image/png','text/html','text/plain'])
  assert.deepEqual([sheet.width,sheet.height], [3456,1980])
  const brief = await readFile('remake-kit/' + lang + '/01-brief.md', 'utf8')
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), brief)
  assert(await page.evaluate(async () => {
    const [item] = await navigator.clipboard.read()
    const html = await (await item.getType('text/html')).text()
    const body = new DOMParser().parseFromString(html,'text/html')
    return body.querySelector('img')?.getAttribute('src')?.startsWith('data:image/png;base64,') && body.querySelector('pre')?.textContent.length > 100
  }))
  await page.click('#copy-cli')
  const cmd = await page.locator('#cmd').textContent()
  await waitClipboard(page, async expected => await navigator.clipboard.readText() === expected, cmd)
  assert(cmd.includes('cp ' + lang + '/BRIEF.md BRIEF.md'))
  assert.equal((cmd.match(/-i refs\//g) ?? []).length, 4)
  execFileSync('/bin/sh',['-n'],{input:cmd})
  const urls = cmd.match(/https:\/\/[^\s]+/g)
  assert(urls?.length)
  for (const url of urls) {
    const parsed = new URL(url)
    assert.equal(parsed.origin, 'https://vibeville.ynot.games')
    assert((await stat('dist' + parsed.pathname)).isFile())
    assert.equal((await page.request.head(origin + parsed.pathname)).status(), 200)
  }
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('.kit-actions a[download]').click()])
  await verifyZip(download)
  const slider = page.locator('.split input').first()
  await slider.focus()
  await page.keyboard.press('ArrowRight')
  assert.equal(await slider.inputValue(), '51')
  console.log(lang, 'four prompts, single PNG, mixed clipboard, CLI, slider and 28 ZIP entries passed')
}

const browser = await chromium.launch({channel:'chrome',headless:true, args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
try {
  for (const mobile of [false,true]) {
    const viewport = mobile ? {width:390,height:844} : {width:1440,height:900}
    const device = mobile ? 'mobile' : 'desktop'
    const ctx = await browser.newContext({viewport,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1,permissions:['clipboard-read','clipboard-write']})
    const page = await ctx.newPage()
    const network = await ctx.newCDPSession(page)
    await network.send('Network.enable')
    await network.send('Network.setCacheDisabled',{cacheDisabled:true})
    page.on('pageerror', e => errors.push(e.message))
    page.on('response', r => {if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())})
    for (const pageName of ['game','remake']) {
      const base = pageName === 'game' ? '/' : '/remake/'
      for (const lang of ['zh','en']) {
        await page.goto(origin + base + '?lang=' + lang,{waitUntil:'networkidle'})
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
          await page.locator('.hero img').evaluate(img => img.decode())
        }
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
        await page.screenshot({path:join(output,pageName+'-'+lang+'-'+device+'.jpg'),type:'jpeg',quality:91})
        if (pageName === 'remake' && !mobile) await verifyKit(page,lang)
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
      const [fallback] = await Promise.all([page.waitForEvent('download'),page.click('[data-image="saffron_t03"]')])
      assert.equal(fallback.suggestedFilename(),'saffron_t03.jpg')
      assert.match(await page.locator('#toast').textContent(),/下载/)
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
  await rm(temp,{recursive:true,force:true})
}
