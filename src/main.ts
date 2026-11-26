import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import {paintedFrame} from './finish'
import { createWorld } from './world'
import { presets, type Lighting, type Village } from './presets'
import './style.css'

const byId = <E extends HTMLElement>(id:string) => document.getElementById(id) as E
const canvas=byId<HTMLCanvasElement>('world'), hud=byId('hud')
const villageSelect=byId<HTMLSelectElement>('village'), timeSelect=byId<HTMLSelectElement>('day')
const mark=document.querySelector('#sunmark')!
mark.innerHTML=Array.from({length:19},(_,i)=>`<path d="M17.2 2.1 19.2 1.2 18.3 15.5 17.6 16.2Z" transform="rotate(${i*360/19} 18 18)"/>`).join('')
const stillReview=import.meta.env.DEV && location.search==='?still-review'
let needsStill=true
const renderer = new T.WebGLRenderer({canvas,preserveDrawingBuffer:stillReview,antialias:true,alpha:false,powerPreference:'high-performance'})
let nativePixels=false
renderer.shadowMap.enabled=true
renderer.shadowMap.autoUpdate=false
renderer.info.autoReset=false
const paint=paintedFrame(renderer)
renderer.shadowMap.type=T.PCFSoftShadowMap
const scene=new T.Scene()
const camera=new T.PerspectiveCamera(36,1,.12,330)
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
  day:{sky:0xb8dcd5,haze:0xc9dcd0,upper:0xe4f1ef,lower:0xd8bc8e,hemi:1.36,sun:0xffedc8,power:2.34},
  dusk:{sky:0xefa987,haze:0xe5b5a1,upper:0xe9b4af,lower:0xbc8261,hemi:.89,sun:0xffa661,power:1.5},
  night:{sky:0x43556e,haze:0x637188,upper:0xa0b4dc,lower:0x8494a3,hemi:.50,sun:0xacc4e6,power:.42}
}
const names={saffron:'Saffron Reach',tern:'Tern Inlet'}
const worlds=new Map<Village,ReturnType<typeof createWorld>>()
let world:ReturnType<typeof createWorld>, village:Village, time:Lighting='day', elapsed=0, frozen=false
function setTime(next:Lighting) {
  if(!(next in environment)) throw Error('Unknown lighting')
  needsStill=true
  time=next
  const e=environment[next]
  scene.background=new T.Color(e.sky)
  scene.fog=new T.FogExp2(e.haze,.0064)
  ambient.color.setHex(e.upper); ambient.groundColor.setHex(e.lower); ambient.intensity=e.hemi
  sun.color.setHex(e.sun); sun.intensity=e.power
  if(next==='night')sun.position.set(-14,24,-30)
  else sun.position.set(-20,29,18)
  document.body.dataset.time=next; timeSelect.value=next
  world.setTime(next);renderer.shadowMap.needsUpdate=true
}
function attach(next:Village) {
  if(!(next in names)) throw Error('Unknown village')
  if(village!==next){
    if(world) scene.remove(world.root)
    if(!worlds.has(next)) worlds.set(next,createWorld(next))
    village=next; world=worlds.get(next)!; scene.add(world.root)
    byId('title').textContent=names[next]; villageSelect.value=next
  }
}
function setPreset(id:string){
  const p=presets[id]
  if(!p) throw Error('Unknown camera preset: '+id)
  attach(p.scene); setTime(p.time)
  orbit.enableDamping=false; orbit.update()
  camera.position.fromArray(p.eye); orbit.target.fromArray(p.target); orbit.update(); orbit.enableDamping=true
  world.resetPlayer(...p.traveler,p.gather)
}
function setScene(next:Village){
  const keep=time
  setPreset(next==='tern'?'tern_t10':'saffron_t00'); setTime(keep)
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
  renderer.setPixelRatio(nativePixels?1:Math.min(devicePixelRatio,1.6,Math.max(1,fullHD)))
  renderer.setSize(innerWidth,innerHeight,false);paint.resize(canvas.width,canvas.height)
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
}
window.addEventListener('resize',resize); resize()
const frameTimes:number[]=[]
let last=0,lastShadow=-Infinity
const draws:number[]=[],faces:number[]=[]
const forward=new T.Vector3(),right=new T.Vector3()
function render(ts:number){
  if(stillReview && frozen && !needsStill)return
  needsStill=false
  const ms=last?ts-last:16.67; last=ts
  frameTimes.push(ms); if(frameTimes.length>180)frameTimes.shift()
  const dt=frozen?0:Math.min(ms/1000,.05)
  elapsed+=dt
  const v=Number(held.has('w'))-Number(held.has('s')),h=Number(held.has('d'))-Number(held.has('a'))
  camera.getWorldDirection(forward);forward.y=0;forward.normalize()
  right.set(-forward.z,0,forward.x)
  const k=dt*2.85/(Math.hypot(h,v)||1)
  const delta=world.move((forward.x*v+right.x*h)*k,(forward.z*v+right.z*h)*k)
  camera.position.add(delta);orbit.target.add(delta)
  world.update(dt,elapsed);orbit.update()
  if(!frozen&&ts-lastShadow>(h||v?100:450)){renderer.shadowMap.needsUpdate=true;lastShadow=ts}
  renderer.info.reset();paint.render(scene,camera,time!=='day')
  draws.push(renderer.info.render.calls);faces.push(renderer.info.render.triangles)
  if(draws.length>180){draws.shift();faces.shift()}
}
function stats(){
  const gl=renderer.getContext(), ext=gl.getExtension('WEBGL_debug_renderer_info')
  const sorted=[...frameTimes].sort((a,b)=>a-b),avg=sorted.reduce((a,b)=>a+b,0)/Math.max(sorted.length,1)
  return {renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',scene:village,time,frameMs:avg,p50Ms:sorted[Math.floor(sorted.length*.5)],p95Ms:sorted[Math.floor(sorted.length*.95)],p99Ms:sorted[Math.floor(sorted.length*.99)],callsRange:[Math.min(...draws),Math.max(...draws)],triangleRange:[Math.min(...faces),Math.max(...faces)],fps:1000/avg,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,resolution:[canvas.width,canvas.height]}
}
setPreset('saffron_t00')
const api={setScene,setTime,setPreset,presets:Object.keys(presets),stats,freeze(value=true,t=2.4){frozen=value;needsStill=true;if(value)elapsed=t},player:()=>world.position(),flock:()=>world.flock(),camera:()=>({eye:camera.position.toArray(),target:orbit.target.toArray()})}
if(import.meta.env.DEV && window.parent!==window && location.search==='?capture'){
  Object.assign(api,{
    nativeResolution(){nativePixels=true;resize()},
    framebuffer(){paint.render(scene,camera,time!=='day');return canvas}
  })
}
Object.assign(window,{__VIBEVILLE__:api})
renderer.setAnimationLoop(render)
