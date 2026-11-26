import { chromium } from 'playwright-core'
import { spawn, execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'
import { runInLocalTab } from './tab-receiver.mjs'
import { checkSample } from './render-checks.js'

const root=fileURLToPath(new URL('../',import.meta.url))
const url=process.env.VIBEVILLE_SHOTS_URL || 'http://127.0.0.1:5288'
const out=join(root,'shots'),work=join(root,'.codex-run','capture')
await mkdir(out,{recursive:true}); await mkdir(work,{recursive:true})
process.env.TMPDIR=work
const profile=await mkdtemp(join(work,'chrome-'))
const options=process.argv.slice(2).filter(x=>!x.startsWith('--'))
const performanceRun=process.argv.includes('--perf')
const soak=process.argv.includes('--soak')
const softwareReview=process.argv.includes('--software-review')
const workload=process.argv.includes('--workload')
if((workload&&(performanceRun||soak)) || ((workload||soak)&&process.argv.includes('--local-tab')))throw Error('Use the Playwright runner for workload and soak tests')
if(softwareReview && (performanceRun||!process.env.VIBEVILLE_REVIEW_BROWSER))throw Error('Visual-only mode requires VIBEVILLE_REVIEW_BROWSER and cannot measure GPU performance')
function makeComparison(key){
  const file=key+'.jpg',img=join(out,file)
execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',join(root,'refs',file),'-i',img,'-filter_complex','[0:v]scale=1296:742,setsar=1[a];[1:v]scale=1296:742,setsar=1[b];[a][b]hstack','-frames:v','1','-q:v','2',join(out,'compare_'+file)])
}
async function isReady(){try{return (await fetch(url,{signal:AbortSignal.timeout(700)})).ok}catch{return false}}
let server, browser
try{
  if(!await isReady()){
    if(process.env.VIBEVILLE_SHOTS_URL)throw Error('Start the requested preview at '+url)
    server=spawn(process.execPath,[resolve(root,'node_modules/vite/bin/vite.js'),'--host','0.0.0.0','--port','5288','--strictPort'],{cwd:root,stdio:'inherit'})
    for(let i=0;i<80&&!await isReady();i++)await delay(120)
    if(!await isReady())throw Error('Vite did not start at '+url)
  }
  const referenceFiles=(await readdir(join(root,'refs'))).filter(x=>/^(tern|saffron)_t\d+\.jpg$/.test(x)).sort()
  const files=referenceFiles.filter(f=>!options.length||options.some(prefix=>f.startsWith(prefix)))
  if(!files.length)throw Error('No matching reference image')
  if(process.argv.includes('--local-tab')){
    const keys=files.map(f=>f.slice(0,-4))
    await runInLocalTab({keys,performanceRun,out,compare:makeComparison})
  }else{
  browser=await chromium.launchPersistentContext(profile,{
    ...(softwareReview?{executablePath:process.env.VIBEVILLE_REVIEW_BROWSER}:{channel:'chrome'}),headless:true,viewport:(performanceRun||soak||workload)?{width:1920,height:1080}:{width:1728,height:990},deviceScaleFactor:1,
    args:[...(softwareReview?['--single-process','--in-process-gpu','--use-gl=angle','--use-angle=swiftshader','--disable-gpu-compositing','--disable-accelerated-2d-canvas','--disable-gpu-rasterization','--enable-unsafe-swiftshader']:['--use-angle=metal']),'--enable-gpu','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding','--no-first-run'],
    ignoreDefaultArgs:['--disable-gpu']
  })
  const page=browser.pages()[0]
  await page.route('**/scripts/render-checks.js', route => route.fulfill({
    path: join(root,'scripts/render-checks.js'),contentType:'text/javascript'
  }))
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  await page.goto(performanceRun||soak?url:url+'/?still-review',{waitUntil:'networkidle'})
  await page.waitForFunction(()=>window.__VIBEVILLE__,null,{timeout:20000})
  const initial=await page.evaluate(()=>window.__VIBEVILLE__.stats())
  checkSample(initial,{hardware:!softwareReview})
  console.log(softwareReview?'Visual review only, '+initial.renderer:initial.renderer)
  const known=await page.evaluate(()=>window.__VIBEVILLE__.presets)
  if(referenceFiles.some(f=>!known.includes(f.slice(0,-4))))throw Error('A reference is missing its camera preset')
  if(performanceRun && process.env.VIBEVILLE_SHOTS_URL)await mkdir(join(out,'site'),{recursive:true})
  const results=[]
  for(const file of soak&&!performanceRun?[]:files){
    const key=file.slice(0,-4)
    const stats=await page.evaluate(async ({key,performanceRun})=>{
      const {waitForDraws}=await import('/scripts/render-checks.js')
      const app=window.__VIBEVILLE__
      app.setPreset(key)
      app.freeze(true,2.4)
      await waitForDraws(window,1)
      if(performanceRun){
        app.freeze(false)
        await waitForDraws(window,222)
      }
      return app.stats()
    },{key,performanceRun}).catch(error=>{throw Error(key+' · '+error.message)})
    try{checkSample(stats,{hardware:!softwareReview,performanceRun})}catch(error){throw Error(key+' · '+error.message+' · '+JSON.stringify(stats))}
    const img=join(out,key+'.jpg')
    if(!performanceRun&&!workload){
      await page.screenshot({path:img,type:'jpeg',quality:94,timeout:60000})
      makeComparison(key)
    }
    const {renderer,resolution,scene,time,calls,triangles}=stats
    if(workload && (resolution[0]!==1920||resolution[1]!==1080))throw Error('Expected native 1920 × 1080')
    results.push(softwareReview||workload?{key,renderer,resolution,scene,time,calls,triangles}:{key,...stats})
    console.log(key,...(performanceRun?[stats.fps.toFixed(2)+' fps','p95 '+stats.p95Ms.toFixed(1)+' ms','peak '+stats.triangleRange[1]+' tris']:[]),calls+' calls',triangles+' tris')
    if(errors.length)throw Error(errors.join('\n'))
  }
  if(soak){
    const report=await page.evaluate(async()=>{
      const {soakWorlds}=await import('/scripts/render-checks.js')
      return soakWorlds(window)
    })
    if(errors.length)throw Error(errors.join('\n'))
    await writeFile(join(out,'soak.json'),JSON.stringify(report,null,2)+'\n')
    const last=report.switches.at(-1)
    console.log(report.switches.length+' switches passed: '+last.geometries+' geometries, '+last.textures+' textures')
  }
  if(process.argv.includes('--interactions')){
    const app=()=>page.evaluate(()=>({p:window.__VIBEVILLE__.player(),geese:window.__VIBEVILLE__.flock(),cam:window.__VIBEVILLE__.camera(),stats:window.__VIBEVILLE__.stats()}))
    await page.evaluate(()=>{window.__VIBEVILLE__.setPreset('tern_t10');window.__VIBEVILLE__.freeze(false)})
    await page.locator('#world').focus()
    const start=await app()
    await page.keyboard.down('d')
    try{
      await page.waitForFunction(([x,z])=>{
        const p=window.__VIBEVILLE__.player()
        return Math.hypot(p[0]-x,p[2]-z)>.95
      },[start.p[0],start.p[2]],{timeout:30000})
    }finally{await page.keyboard.up('d')}
    const walked=await app()
    if(Math.hypot(walked.p[0]-start.p[0],walked.p[2]-start.p[2])<.6)throw Error('Traveler did not walk')
    if(walked.geese.length!==4||walked.geese.some((g,i)=>Math.hypot(g[0]-start.geese[i][0],g[1]-start.geese[i][1])<.1))throw Error('Goose flock did not follow')
    if(Math.abs((walked.cam.target[0]-start.cam.target[0])-(walked.p[0]-start.p[0]))>.02)throw Error('Camera did not follow')
    await page.mouse.move(810,440);await page.mouse.down();await page.mouse.move(1010,480,{steps:9});await page.mouse.up();await page.waitForTimeout(300)
    const orbited=await app()
    if(Math.abs(orbited.cam.eye[0]-walked.cam.eye[0])<.4)throw Error('Drag did not orbit')
    const dist=c=>Math.hypot(...c.eye.map((v,i)=>v-c.target[i]))
    await page.mouse.wheel(0,-340);await page.waitForTimeout(400)
    if(Math.abs(dist((await app()).cam)-dist(orbited.cam))<.5)throw Error('Wheel did not zoom')
    await page.keyboard.press('h');if(await page.locator('#hud').isVisible())throw Error('HUD did not hide')
    await page.keyboard.press('h');if(!await page.locator('#hud').isVisible())throw Error('HUD did not return')
    await page.evaluate(()=>window.__VIBEVILLE__.setPreset('tern_t10'))
    await page.selectOption('#day','night')
    await page.waitForTimeout(350);if((await app()).stats.time!=='night')throw Error('Night switch failed')
    await page.screenshot({path:join(out,'tern_night.jpg'),type:'jpeg',quality:94})
    await page.selectOption('#village','saffron')
    if((await app()).stats.scene!=='saffron'||(await app()).stats.time!=='night')throw Error('Scene switch lost lighting')
    await page.selectOption('#day','day')
    await page.evaluate(async()=>{const {waitForDraws}=await import('/scripts/render-checks.js');await waitForDraws(window,1)})
    if(errors.length)throw Error(errors.join('\n'))
    console.log('Passed keyboard, flock, camera follow, orbit, zoom, HUD, night, and scene-switch checks')
  }
  const report=workload?{measurement:'Frozen preset workload, including requested shadow and reflection refresh',frames:results}:results
  checkSample(await page.evaluate(()=>window.__VIBEVILLE__.stats()),{hardware:!softwareReview})
  if(results.length)await writeFile(join(out,performanceRun?(process.env.VIBEVILLE_SHOTS_URL?'site/performance.json':'performance.json'):workload?'workload.json':'capture.json'),JSON.stringify(report,null,2)+'\n')
  }
}finally{
  if(browser)await browser.close()
  if(server)server.kill('SIGTERM')
  await rm(profile,{recursive:true,force:true})
}
