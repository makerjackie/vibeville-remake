import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import {paintedFrame} from './finish'
import { createWorld } from './world'
import {fineDetailLayer} from './geometry'
import { presets, type Lighting, type Village } from './presets'
import { setupLanguage, type Language } from './site/locale'
import './style.css'

const byId = <E extends HTMLElement>(id:string) => document.getElementById(id) as E
const canvas=byId<HTMLCanvasElement>('world'), hud=byId('hud')
const villageSelect=byId<HTMLSelectElement>('village'), timeSelect=byId<HTMLSelectElement>('day')
const stillReview=import.meta.env.DEV && location.search==='?still-review'
let needsStill=true
// The paint pass performs edge antialiasing at the native target resolution.
const renderer = new T.WebGLRenderer({canvas,preserveDrawingBuffer:stillReview,antialias:false,alpha:false,powerPreference:'high-performance'})
let nativePixels=false
let reducedQuality = false
let qualityMs = 0, qualityFrames = 0, settleFrames = 2
function resetQualityWindow() {
  qualityMs = qualityFrames = 0
  settleFrames = 2
}
document.addEventListener('visibilitychange', resetQualityWindow)
renderer.shadowMap.enabled=true
renderer.shadowMap.autoUpdate=false
renderer.info.autoReset=false
const paint=paintedFrame(renderer)
renderer.shadowMap.type=T.PCFSoftShadowMap
const scene=new T.Scene()
const background=new T.Color(),fog=new T.FogExp2(0xc9dcd0,.0064)
scene.background=background
scene.fog=fog
const camera=new T.PerspectiveCamera(36,1,.12,330)
camera.layers.enable(fineDetailLayer)
const orbit=new OrbitControls(camera,canvas)
orbit.enableDamping=true
orbit.dampingFactor=.11
orbit.enablePan=false
orbit.minDistance=4
orbit.maxDistance=69
orbit.minPolarAngle=.16
orbit.maxPolarAngle=Math.PI*.477
const ambient=new T.HemisphereLight(0xfff6dc,0xb3a084,1.65)
const sun=new T.DirectionalLight(0xffebcc,2)
sun.position.set(-20,29,18)
sun.castShadow=true
sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-28,right:28,top:26,bottom:-25,far:90,near:.5})
sun.shadow.bias=-.00025
sun.shadow.normalBias=.025
scene.add(ambient,sun)
const environment = {
  day:{sky:0xb8dcd5,haze:0xb7cdc7,density:.00435,upper:0xe3efef,lower:0xc4c3af,hemi:1.20,sun:0xffefd8,power:2.65},
  dusk:{sky:0xefa987,haze:0xe2b09c,density:.0058,upper:0xefbcb5,lower:0xc28b70,hemi:.93,sun:0xffaa69,power:1.65},
  night:{sky:0x43556e,haze:0x637188,density:.0064,upper:0xa0b4dc,lower:0x8494a3,hemi:.50,sun:0xacc4e6,power:.42}
}
const names = { zh: {saffron:'藏红湾', tern:'燕鸥湾'}, en: {saffron:'Saffron Reach', tern:'Tern Inlet'} }
let language: Language = 'zh'
const touch = matchMedia('(pointer: coarse)')
function localize(lang: Language) {
  language = lang
  const zh = lang === 'zh'
  const times = zh ? ['白天','黄昏','夜晚'] : ['Daylight','Dusk','Night']
  for (const option of villageSelect.options) option.textContent = names[lang][option.value as Village]
  Array.from(timeSelect.options).forEach((option, i) => option.textContent = times[i])
  villageSelect.setAttribute('aria-label', zh ? '场景' : 'Village')
  timeSelect.setAttribute('aria-label', zh ? '时间' : 'Time of day')
  byId('title').textContent = names[lang][village || 'saffron']
  byId('edition').textContent = zh ? '复刻版' : 'Remake'
  byId('guide').textContent = zh ? '如何复刻 →' : 'How to remake it →'
  byId<HTMLAnchorElement>('guide').href = zh ? '/remake/' : '/remake/en/'
  byId('byline').textContent = zh ? '原作' : 'Original by'
  byId('disclaimer').textContent = zh ? '本站为非官方复刻' : 'Unofficial remake'
  const hints = touch.matches
    ? zh ? '拖动旋转 · 双指缩放' : 'Drag to orbit · Pinch to zoom'
    : zh ? '拖拽旋转 · 滚轮缩放 · WASD 行走 · H 隐藏' : 'Drag to orbit · Scroll to zoom · WASD to walk · H to hide'
  document.querySelector('.hints')!.textContent = hints
  canvas.setAttribute('aria-label', hints)
}
const worlds=new Map<Village,ReturnType<typeof createWorld>>()
let world:ReturnType<typeof createWorld>, village:Village, time:Lighting='day', elapsed=0, frozen=false
function setTime(next:Lighting) {
  if(!(next in environment)) throw Error('Unknown lighting')
  needsStill=true
  resetQualityWindow()
  time=next
  const e=environment[next]
  background.setHex(e.sky)
  fog.color.setHex(e.haze)
  fog.density=e.density
  ambient.color.setHex(e.upper); ambient.groundColor.setHex(e.lower); ambient.intensity=e.hemi
  sun.color.setHex(e.sun); sun.intensity=e.power
  if(next==='night')sun.position.set(-14,24,-30)
  else sun.position.set(-20,29,18)
  document.body.dataset.time=next; timeSelect.value=next
  world.setTime(next);renderer.shadowMap.needsUpdate=true
}
function attach(next:Village) {
  if(!(next in names.zh)) throw Error('Unknown village')
  if(village!==next){
    if(world) scene.remove(world.root)
    if(!worlds.has(next)) worlds.set(next,createWorld(next))
    village=next; world=worlds.get(next)!; scene.add(world.root)
    byId('title').textContent=names[language][next]; villageSelect.value=next
  }
}
function applyPreset(id:string, lighting?:Lighting){
  const p=presets[id]
  if(!p) throw Error('Unknown camera preset: '+id)
  attach(p.scene); setTime(lighting??p.time)
  orbit.enableDamping=false; orbit.update()
  camera.position.fromArray(p.eye); orbit.target.fromArray(p.target); orbit.update(); orbit.enableDamping=true
  world.resetPlayer(...p.traveler,p.gather)
}
function setPreset(id:string){applyPreset(id)}
function setScene(next:Village){
  applyPreset(next==='tern'?'tern_t10':'saffron_t00',time)
}
villageSelect.onchange=()=>{setScene(villageSelect.value as Village);villageSelect.blur()}
timeSelect.onchange=()=>{setTime(timeSelect.value as Lighting);timeSelect.blur()}
const held=new Set<string>()
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return
  const key=e.key.toLowerCase()
  if(key==='h'&&!e.repeat) hud.hidden=!hud.hidden
  if('wasd'.includes(key)&&key.length===1&&!(e.target instanceof HTMLSelectElement)){held.add(key);e.preventDefault()}
})
window.addEventListener('keyup',e=>held.delete(e.key.toLowerCase()))
window.addEventListener('blur',()=>held.clear())
function resize(){
  const fullHD=Math.sqrt(1920*1080/(innerWidth*innerHeight))
  const ratio = nativePixels ? 1 : Math.min(devicePixelRatio,1.6,Math.max(1,fullHD))
  renderer.setPixelRatio(ratio * (reducedQuality ? .72 : 1))
  renderer.setSize(innerWidth,innerHeight,false);paint.resize(canvas.width,canvas.height)
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
}
window.addEventListener('resize',resize); resize()
const gl=renderer.getContext() as WebGL2RenderingContext
function readRenderer(){
  const ext=gl.getExtension('WEBGL_debug_renderer_info')
  return ext?String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)):'unknown'
}
let rendererName=readRenderer(), contextLossCount=0, zeroDrawFrames=0, renderedFrames=0, gpuWaitFrames=0
const inFlight:WebGLSync[]=[]
const frameTimes:number[]=[], draws:number[]=[], faces:number[]=[]
let last=0,lastShadow=-Infinity
canvas.addEventListener('webglcontextlost',()=>{
  contextLossCount++
  inFlight.length=0
  last=0
  frameTimes.length=draws.length=faces.length=0
})
canvas.addEventListener('webglcontextrestored',()=>{
  rendererName=readRenderer()
  setTime(time)
})
function health(){
  return {contextLost:gl.isContextLost(), contextLossCount, zeroDrawFrames, renderedFrames, gpuWaitFrames}
}
function drawWorld(){
  renderer.info.reset()
  world.reflect(renderer,scene,camera,reducedQuality ? 2 : 1)
  const sceneCalls=paint.render(scene,camera,time)
  if(sceneCalls===0 && !gl.isContextLost())zeroDrawFrames++
  return sceneCalls
}
const forward=new T.Vector3(),right=new T.Vector3()
function render(ts:number){
  if(gl.isContextLost() || (stillReview && frozen && !needsStill))return
  // rAF can run ahead of Metal. Allow two outstanding frames, including their
  // shadow and mirror passes. The next accepted interval includes the entire wait.
  if(inFlight.length===2){
    const status=gl.clientWaitSync(inFlight[0],0,0)
    if(status===gl.TIMEOUT_EXPIRED){gpuWaitFrames++;return}
    gl.deleteSync(inFlight.shift()!)
  }
  needsStill=false
  const ms=last?ts-last:0
  const dt=frozen?0:Math.min(ms/1000,.05)
  elapsed+=dt
  const v=Number(held.has('w'))-Number(held.has('s')),h=Number(held.has('d'))-Number(held.has('a'))
  camera.getWorldDirection(forward);forward.y=0;forward.normalize()
  right.set(-forward.z,0,forward.x)
  const k=dt*2.85/(Math.hypot(h,v)||1)
  const delta=world.move((forward.x*v+right.x*h)*k,(forward.z*v+right.z*h)*k)
  camera.position.add(delta);orbit.target.add(delta)
  world.update(dt,elapsed);orbit.update()
  if(!frozen&&ts-lastShadow>(h||v?100:450)*(reducedQuality ? 2 : 1)){renderer.shadowMap.needsUpdate=true;lastShadow=ts}
  const sceneCalls=drawWorld()
  if(gl.isContextLost())return
  if(sceneCalls===0){last=0;return}
  const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
  if(fence){inFlight.push(fence);gl.flush()}
  renderedFrames++; last=ts
  if (!reducedQuality && !frozen && !document.hidden && ms > 0) {
    if (settleFrames > 0) settleFrames--
    else {
      qualityMs += ms
      qualityFrames++
      if (qualityMs >= 3000) {
        if (qualityMs / qualityFrames > 25) {
          reducedQuality = true
          resize()
        }
        qualityMs = qualityFrames = 0
      }
    }
  }
  if (recording) {
    if(ms>0){frameTimes.push(ms);if(frameTimes.length>180)frameTimes.shift()}
    draws.push(renderer.info.render.calls);faces.push(renderer.info.render.triangles)
    if(draws.length>180){draws.shift();faces.shift()}
  }
}
// The debug client starts collecting a detailed frame window on first request.
let recording = import.meta.env.DEV
function stats(){
  recording = true
  const state=health()
  const sorted=[...frameTimes].sort((a,b)=>a-b),avg=sorted.reduce((a,b)=>a+b,0)/Math.max(sorted.length,1)
  const range=(values:number[], current:number)=>values.length?[Math.min(...values),Math.max(...values)]:[current,current]
  return {renderer:rendererName, reducedQuality, scene:village,time, ...state, memory:{...renderer.info.memory},
    programs:renderer.info.programs?.length, sampleFrames:sorted.length, frameMs:avg,
    p50Ms:sorted[Math.floor(sorted.length*.5)],p95Ms:sorted[Math.floor(sorted.length*.95)],p99Ms:sorted[Math.floor(sorted.length*.99)],
    callsRange:range(draws,renderer.info.render.calls),triangleRange:range(faces,renderer.info.render.triangles),fps:avg && last && !state.contextLost?1000/avg:0,
    calls:state.contextLost?0:renderer.info.render.calls,triangles:state.contextLost?0:renderer.info.render.triangles,resolution:[canvas.width,canvas.height]}
}
setupLanguage('game', localize)
touch.addEventListener('change', () => localize(language))
setPreset('saffron_t00')
const api={setScene,setTime,setPreset,presets:Object.keys(presets),stats,health,freeze(value=true,t=2.4){frozen=value;needsStill=true;if(value)elapsed=t},player:()=>world.position(),flock:()=>world.flock(),camera:()=>({eye:camera.position.toArray(),target:orbit.target.toArray()})}
if(import.meta.env.DEV && window.parent!==window && location.search==='?capture'){
  Object.assign(api,{
    nativeResolution(){nativePixels=true;resize()},
    framebuffer(){drawWorld();return canvas}
  })
}
Object.assign(window,{__VIBEVILLE__:api})
renderer.setAnimationLoop(render)
