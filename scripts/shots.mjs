import { chromium } from 'playwright-core'
import { spawn, execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'

const root=fileURLToPath(new URL('../',import.meta.url))
const url='http://127.0.0.1:5288'
const out=join(root,'shots'),work=join(root,'.codex-run','capture')
await mkdir(out,{recursive:true}); await mkdir(work,{recursive:true})
process.env.TMPDIR=work
const profile=await mkdtemp(join(work,'chrome-'))
const options=process.argv.slice(2).filter(x=>!x.startsWith('--'))
const performanceRun=process.argv.includes('--perf')
async function isReady(){try{return (await fetch(url,{signal:AbortSignal.timeout(700)})).ok}catch{return false}}
let server, browser
try{
  if(!await isReady()){
    server=spawn(process.execPath,[resolve(root,'node_modules/vite/bin/vite.js'),'--host','0.0.0.0','--port','5288','--strictPort'],{cwd:root,stdio:'inherit'})
    for(let i=0;i<80&&!await isReady();i++)await delay(120)
    if(!await isReady())throw Error('Vite did not start at '+url)
  }
  const referenceFiles=(await readdir(join(root,'refs'))).filter(x=>/^(tern|saffron)_t\d+\.jpg$/.test(x)).sort()
  browser=await chromium.launchPersistentContext(profile,{
    channel:'chrome',headless:true,viewport:performanceRun?{width:1920,height:1080}:{width:1728,height:990},deviceScaleFactor:1,
    args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding','--no-first-run'],
    ignoreDefaultArgs:['--disable-gpu']
  })
  const page=browser.pages()[0]
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  await page.goto(url,{waitUntil:'networkidle'})
  await page.waitForFunction(()=>window.__VIBEVILLE__,{timeout:20000})
  const initial=await page.evaluate(()=>window.__VIBEVILLE__.stats())
  if(!initial.renderer||/SwiftShader|llvmpipe|unknown/i.test(initial.renderer))throw Error('Hardware WebGL required: '+initial.renderer)
  console.log(initial.renderer)
  const known=await page.evaluate(()=>window.__VIBEVILLE__.presets)
  if(referenceFiles.some(f=>!known.includes(f.slice(0,-4))))throw Error('A reference is missing its camera preset')
  const files=referenceFiles.filter(f=>!options.length||options.some(prefix=>f.startsWith(prefix)))
  if(!files.length)throw Error('No matching reference image')
  const results=[]
  for(const file of files){
    const key=file.slice(0,-4)
    await page.evaluate(k=>{const app=window.__VIBEVILLE__;app.setPreset(k);app.freeze(true,2.4)},key)
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done)))))
    const img=join(out,key+'.jpg')
    await page.screenshot({path:img,type:'jpeg',quality:94,timeout:60000})
    execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',join(root,'refs',file),'-i',img,'-filter_complex','[0:v]scale=1296:742,setsar=1[a];[1:v]scale=1296:742,setsar=1[b];[a][b]hstack','-frames:v','1','-q:v','2',join(out,'compare_'+file)])
    if(performanceRun){
      await page.evaluate(()=>window.__VIBEVILLE__.freeze(false))
      await page.evaluate(()=>new Promise(done=>{let frames=0;function next(){if(++frames>=222)done();else requestAnimationFrame(next)}requestAnimationFrame(next)}))
    }
    const stats=await page.evaluate(()=>window.__VIBEVILLE__.stats())
    results.push({key,...stats});console.log(key,Math.round(stats.fps)+' fps',stats.calls+' calls',stats.triangles+' tris')
    if(errors.length)throw Error(errors.join('\n'))
  }
  await writeFile(join(out,performanceRun?'performance.json':'capture.json'),JSON.stringify(results,null,2)+'\n')
}finally{
  if(browser)await browser.close()
  if(server)server.kill('SIGTERM')
  await rm(profile,{recursive:true,force:true})
}
