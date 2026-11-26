import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { elevationTexture,shore } from '../landscape'
import type { Lighting, Village } from '../presets'

import {pigmentSheet} from './pigment'

const maxLamps = 6
let waveTexture: T.DataTexture | undefined

// Two flow directions, a broad paint wash and sparse, tapered brush marks share one tile.
function makeWaveTexture() {
  if (waveTexture) return waveTexture
  const size = 256
  const data = new Uint8Array(size * size * 4)
  const tau = Math.PI * 2
  for (let j=0; j<size; j++) for (let i=0; i<size; i++) {
    const u=i/size*tau, v=j/size*tau, k=(j*size+i)*4
    const a=Math.sin(8*v + 1.7*Math.sin(2*u+v)+.36*Math.cos(7*u))
    const b=Math.sin(14*v-2*u+1.36*Math.cos(3*u-v)+.48*Math.sin(5*u))
    const c=Math.cos(4*v+2*u+1.4*Math.sin(2*v-u))
    data[k]=Math.round(128+68*a+29*b+27*c)
    data[k+1]=Math.round(128+78*Math.cos(9*v+u+1.6*Math.sin(4*u-v))+42*b)
    data[k+2]=Math.round(128+66*c+30*Math.sin(2*v-u)+24*Math.sin(3*u+v))
  }
  let seed=347793
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
  for (let i=0; i<224; i++) {
    const x=rand()*size, y=rand()*size, length=2+rand()**2*14, slope=(rand()-.5)*.065
    const width=.40+rand()*.67, intensity=.42+rand()*.57
    for (let du=-Math.ceil(length); du<=Math.ceil(length); du++) {
      const envelope=1-(du/length)**2
      if(envelope<=0)continue
      const xx=(Math.floor(x)+du+size)%size
      const center=y+slope*du+envelope*.64
      for(let row=Math.floor(center-2); row<=Math.ceil(center+2); row++) {
        const coverage=Math.max(0,1-Math.abs(row-center)/(width*Math.sqrt(envelope)+.48))
        const offset=(((row+size)%size)*size+xx)*4+3
        data[offset]=Math.max(data[offset],Math.round(255*intensity*coverage*envelope**.28))
      }
    }
  }
  const tex=new T.DataTexture(data,size,size,T.RGBAFormat)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=true
  tex.anisotropy=4
  tex.needsUpdate=true
  waveTexture=tex
  return tex
}

const waterVertex = /* glsl */`
  uniform mat4 textureMatrix;
  varying vec3 surface;
  varying vec4 mirrorCoord;
  void main() {
    vec4 local=vec4(position,1.0);
    surface=(modelMatrix*local).xyz;
    mirrorCoord=textureMatrix*local;
    gl_Position=projectionMatrix*modelViewMatrix*local;
  }
`
const waterFragment = /* glsl */`
  uniform sampler2D tDiffuse, elevations, flow, pigment;
  uniform vec3 deep, lagoon, lace, horizon;
  uniform float clock, darkness;
  uniform int lampCount;
  // xy is the intersection of the viewing ray to the mirrored lamp with the sea.
  // zw is the projected unit vector towards the eye, along its streak.
  uniform vec4 gleams[${maxLamps}];
  uniform float lampWeight[${maxLamps}];
  varying vec3 surface;
  varying vec4 mirrorCoord;
  void main() {
    vec2 p=surface.xz;
    float land=texture2D(elevations,p/88.+.5).r*10.-3.;
    if(max(abs(p.x),abs(p.y))>43.7)land=-3.;
    vec2 drift=vec2(.0018,-.0105)*clock;
    vec4 swell=texture2D(flow,p*vec2(.055,.129)+drift);
    vec4 rill=texture2D(flow,p*vec2(.089,.223)-drift*.64+vec2(.12,.37));
    float broad=.67*swell.b+.33*rill.b;
    float brush=clamp(swell.a+rill.a*.44,0.,1.);
    vec2 slope=(swell.rg-.5)*1.38+(rill.gr-.5)*.64;
    float dist=distance(cameraPosition,surface);
    float shallow=smoothstep(-2.0,-.02,land);
    vec3 body=mix(deep,lagoon,.20*broad+.66*shallow);
    vec2 sweep=p*vec2(.092,.34)+vec2(.014*swell.g,.007*swell.r)+drift*.36;
    vec3 paint=texture2D(pigment,sweep).rgb-.5;
    float dry=smoothstep(.12,.30,paint.r)*smoothstep(.015,.23,paint.b);
    body*=exp2(vec3(.75,.82,.92)*paint.r+vec3(.20,.07,-.21)*paint.g);
    body*=.95+.08*broad;

    vec2 projectUV=mirrorCoord.xy/mirrorCoord.w;
    vec2 warped=projectUV+slope*vec2(.17,.082)/max(8.,mirrorCoord.w);
    vec2 inside=smoothstep(vec2(0.),vec2(.025),warped)*smoothstep(vec2(0.),vec2(.025),1.-warped);
    vec3 reflected=texture2D(tDiffuse,clamp(warped,.002,.998)).rgb;
    // A planar mirror maps a whole lit facade into the inlet. Keep its muted
    // silhouette; the lamp cores scatter only along the actual eye/lamp rays below.
    float warm=smoothstep(.015,.22,reflected.r-.68*reflected.b);
    vec3 muted=min(reflected,vec3(.055,.052,.049));
    reflected=mix(reflected,muted,darkness*warm*.96);
    float facing=abs(normalize(cameraPosition-surface).y);
    float reflection=.44+.08*(1.-facing)-.08*shallow;
    vec3 varnish=mix(vec3(.48,.78,.74),vec3(.80,.91,.96),darkness);
    vec3 color=mix(body,reflected*varnish,reflection*inside.x*inside.y);
    color=mix(color,lace,(brush*.80+.37*dry)*mix(.50,.25,darkness));

    if(darkness>.05) {
      float strength=0.;
      for(int i=0;i<${maxLamps};i++) {
        if(i>=lampCount)break;
        vec2 rel=p-gleams[i].xy, axis=gleams[i].zw;
        float along=dot(rel,axis);
        float across=dot(rel,vec2(-axis.y,axis.x))+.153*slope.x+.078*sin(along*2.7+clock*.72+float(i));
        float width=.040+.093*broad+.047*max(0.,1.-abs(along)*.24);
        float shape=exp2(-across*across/(width*width)-along*along*.116);
        float crests=.52+.48*sin(along*(8.8+1.4*float(i))+5.2*swell.r+3.9*rill.g-clock*.85);
        float breaks=smoothstep(.41,.84,crests)*smoothstep(.12,.71,.31+abs(slope.y)+paint.r*.55);
        float gaps=smoothstep(-.69,.49,sin(along*2.34+float(i)*1.91+3.7*rill.r));
        strength+=shape*breaks*(.20+.80*gaps)*lampWeight[i];
      }
      color+=vec3(.87,.41,.118)*min(1.15,strength)*darkness;
    }

    float coast=1.-smoothstep(.022,.095,abs(land+.060+.035*slope.x));
    color=mix(color,lace,coast*mix(.83,.38,darkness));
    color=mix(color,horizon,mix(.53,.70,darkness)*smoothstep(41.,151.,dist));
    float alpha=1.-.25*shallow*(1.-coast*.85);
    gl_FragColor=vec4(color,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const palettes={
  day: ['#32aab4','#83dfd3','#e8f4d7','#b1d5cd'],
  dusk: ['#497e86','#99b6a4','#f1dfb3','#caa79c'],
  night: ['#224b62','#457482','#9caab3','#5c6e85'],
} as const

export function reflectingWater(id:Village) {
  const shader={
    name:'Shore reflections',
    uniforms:{
      color:{value:new T.Color()},tDiffuse:{value:null},textureMatrix:{value:new T.Matrix4()},
      elevations:{value:null},flow:{value:null},pigment:{value:null},
      deep:{value:new T.Color()},lagoon:{value:new T.Color()},lace:{value:new T.Color()},horizon:{value:new T.Color()},
      clock:{value:0},darkness:{value:0},lampCount:{value:0},lampWeight:{value:new Float32Array(maxLamps)},gleams:{value:Array.from({length:maxLamps},()=>new T.Vector4())}
    },
    vertexShader:waterVertex, fragmentShader:waterFragment
  }
  const surface=new Reflector(new T.PlaneGeometry(450,450), {
    textureWidth:480, textureHeight:270, multisample:0, clipBias:.001, shader,
  })
  surface.rotation.x=-Math.PI/2
  surface.name='Painted reflecting inlet'
  surface.renderOrder=-1
  const material=surface.material as T.ShaderMaterial
  material.transparent=true
  const u=material.uniforms
  u.elevations.value=elevationTexture(id)
  u.flow.value=makeWaveTexture();u.pigment.value=pigmentSheet()
  const markers:T.Vector3[]=[]
  let refresh=true, lastReflection=-Infinity
  const previousEye=new T.Vector3(), previousAim=new T.Quaternion(), eye=new T.Vector3()
  // Reflector implements the three-argument form of the Object3D hook.
  const renderMirror=surface.onBeforeRender.bind(surface) as (renderer:T.WebGLRenderer,scene:T.Scene,camera:T.Camera)=>void
  surface.onBeforeRender=()=>{}
  function reflect(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.Camera,intervalScale:number){
    camera.updateWorldMatrix(true,false)
    eye.setFromMatrixPosition(camera.matrixWorld)
    for(let i=0;i<markers.length;i++){
      const p=markers[i],ratio=p.y/Math.max(.05,eye.y+p.y)
      const dx=eye.x-p.x,dz=eye.z-p.z,inv=1/(Math.hypot(dx,dz)||1)
      u.gleams.value[i].set(p.x+dx*ratio,p.z+dz*ratio,dx*inv,dz*inv)
    }
    const now=performance.now(), moved=eye.distanceToSquared(previousEye)>.013 || Math.abs(camera.quaternion.dot(previousAim))<.99997
    // Texture coordinates remain tied to world space while the previous projection is reused.
    if(!refresh && (renderer.shadowMap.needsUpdate || now-lastReflection<(moved?75:320)*intervalScale))return
    // Complete the mirror before the village pass, keeping its color and depth tiles together.
    surface.updateWorldMatrix(true,false)
    renderMirror(renderer,scene,camera)
    previousEye.copy(eye);previousAim.copy(camera.quaternion)
    lastReflection=now;refresh=false
  }
  function setTime(t:Lighting){
    const [a,b,c,d]=palettes[t]
    u.deep.value.set(a);u.lagoon.value.set(b);u.lace.value.set(c);u.horizon.value.set(d)
    u.darkness.value=t==='day'?0:t==='dusk'?.47:1
    refresh=true
  }
  setTime('day')
  return {
    mesh:surface,reflect,
    update(t:number){u.clock.value=t},
    setTime,
    setLights(points:T.Vector3[]){
      markers.length=0
      // Shoreward fixtures have a clear path to the water and give the longest visible reflections.
      for(const p of [...points].sort((a,b)=>b.z-a.z)){
        if(markers.length===maxLamps)break
        if(!markers.some(old=>(old.x-p.x)**2+(old.z-p.z)**2<1.0))markers.push(p.clone())
      }
      markers.forEach((p,i)=>{u.lampWeight.value[i]=.20+.80*Math.exp(-.26*Math.max(0,shore(id,p.x)-p.z))})
      u.lampCount.value=markers.length
      refresh=true
    }
  }
}
