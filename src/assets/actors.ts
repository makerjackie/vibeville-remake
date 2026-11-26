import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

type Triple = [number, number, number]
type Spot = [number, number]
const zero:Triple=[0,0,0]
const rotation = new T.Euler()
const turn = new T.Quaternion()
const up = new T.Vector3(0,1,0)
const material = new T.MeshLambertMaterial({vertexColors:true})

/** Bake tiny costume details into the rigid body part they follow. */
class Part {
  private pieces:T.BufferGeometry[]=[]
  shape(geometry:T.BufferGeometry, color:number, at:Triple, scale:Triple, tilt:Triple=zero) {
    const g=geometry.index?geometry.toNonIndexed():geometry
    const pos=g.getAttribute('position'), colors:number[]=[]
    const paint=new T.Color(color)
    for(let i=0;i<pos.count;i+=3){
      const grain=.975+.024*Math.sin(i*.773)
      for(let j=0;j<3;j++)colors.push(paint.r*grain,paint.g*grain,paint.b*grain)
    }
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.deleteAttribute('uv')
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...at),turn.setFromEuler(rotation.set(...tilt)),new T.Vector3(...scale)))
    this.pieces.push(g)
    if(g!==geometry)geometry.dispose()
  }
  round(color:number, at:Triple, radii:Triple, tilt:Triple=zero, sides=10,rings=6) {
    this.shape(new T.SphereGeometry(1,sides,rings),color,at,radii,tilt)
  }
  box(color:number,at:Triple,size:Triple,tilt:Triple=zero) {
    this.shape(new T.BoxGeometry(),color,at,size,tilt)
  }
  tube(color:number,at:Triple,top:number,bottom:number,height:number,scale:Triple=[1,1,1],tilt:Triple=zero,sides=10) {
    this.shape(new T.CylinderGeometry(top,bottom,height,sides),color,at,scale,tilt)
  }
  stick(color:number, a:Triple,b:Triple,base:number,tip:number,sides=7){
    const start=new T.Vector3(...a), end=new T.Vector3(...b),delta=end.clone().sub(start)
    const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(up,delta.clone().normalize()))
    this.tube(color,start.lerp(end,.5).toArray(),tip,base,delta.length(),[1,1,1],[e.x,e.y,e.z],sides)
  }
  finish(){
    const geo=mergeGeometries(this.pieces)!
    this.pieces.forEach(g=>g.dispose())
    return geo
  }
}

const leather=0x6a4432, brown=0x704634, brass=0xcc9945, skin=0xb97750, teal=0x438781, red=0xb9432d
function travelerBody(){
  const p=new Part()
  p.round(0x87643c,[0,.57,-.008],[.164,.122,.119])
  p.tube(0xd8b884,[0,.774,.006],.162,.149,.32,[1,1,.82])
  // Short turquoise traveling coat, with split fronts edged in ochre.
  for(const side of [-1,1]) {
    p.round(teal,[side*.121,.775,-.016],[.065,.2,.129],[.04,0,side*.076])
    p.stick(0xa7a16e,[side*.084,.629,.112],[side*.096,.938,.105],.012,.016)
  }
  p.tube(leather,[0,.655,0],.166,.163,.044,[1,1,.84])
  p.box(brass,[.011,.657,.14],[.053,.041,.014])
  p.round(0xb18b4e,[.168,.649,.055],[.058,.069,.044])
  // Oversized leather pack, front straps and a dark green canvas roll across the shoulders.
  p.round(0x865935,[0,.82,-.173],[.172,.224,.124])
  p.box(0x92623c,[0,.823,-.229],[.239,.246,.091])
  p.round(0xb07945,[0,.955,-.226],[.17,.078,.077])
  p.tube(0x748b77,[0,.99,-.17],.074,.074,.414,[1,1,1],[0,0,Math.PI*.5],12)
  for(const s of [-1,1]){
    p.tube(leather,[s*.129,.99,-.17],.077,.077,.031,[1,1,1],[0,0,Math.PI*.5],12)
    p.tube(0x586658,[s*.21,.99,-.17],.046,.046,.008,[1,1,1],[0,0,Math.PI*.5])
    p.stick(brown,[s*.126,.922,.116],[s*.096,.707,.105],.018,.018)
    p.box(leather,[s*.09,.851,-.281],[.031,.151,.016])
    p.box(brass,[s*.09,.845,-.29],[.039,.034,.009])
  }
  // Scarf and tied ends, cropped hair and face under the hat.
  p.tube(skin,[0,.985,.009],.082,.071,.114)
  p.tube(red,[0,.98,.009],.102,.125,.071,[1,1,.89],[.045,0,-.078])
  p.round(0xd05d3a,[-.066,.958,.09],[.057,.042,.042])
  p.round(red,[-.081,.888,.106],[.04,.09,.023],[.13,-.08,-.14])
  p.round(skin,[0,1.115,.023],[.152,.169,.136])
  p.round(0x513d30,[0,1.19,-.008],[.158,.114,.14])
  for(const s of [-1,1]){
    p.round(skin,[s*.147,1.105,.015],[.032,.048,.027])
    p.round(0x513b2c,[s*.124,1.165,.048],[.032,.072,.067])
    p.round(0x372c24,[s*.065,1.135,.144],[.014,.019,.01])
    p.box(0x533928,[s*.067,1.166,.141],[.044,.011,.008],[0,0,s*.095])
    p.round(0xbf7958,[s*.089,1.09,.132],[.03,.014,.007])
  }
  p.round(0xc78660,[0,1.104,.158],[.029,.027,.026])
  p.box(0x98583f,[.002,1.061,.15],[.032,.008,.006],[0,0,.05])

  // The layered brim catches a narrow ring of light; the crown narrows toward its top.
  p.tube(0xc69549,[0,1.272,.017],.235,.272,.035,[1,1,.94],[.014,0,-.028],24)
  p.round(0xe1bb66,[0,1.286,.017],[.272,.027,.253],[.015,0,-.028],24,4)
  p.tube(0xd9b563,[0,1.349,.009],.126,.165,.124,[1,1,.93],[.015,0,-.025],16)
  p.round(0xe1be71,[0,1.409,.009],[.128,.032,.117],[.015,0,-.025],16,4)
  p.tube(0x76513a,[0,1.313,.009],.159,.166,.038,[1,1,.94],[.015,0,-.025],16)
  p.stick(0xe3c99a,[-.12,1.331,.098],[-.17,1.408,.086],.019,.002)
  return p.finish()
}

function arm(s:number) {
  const p=new Part()
  p.round(teal,[s*.012,-.071,0],[.073,.099,.08],[0,0,s*.065])
  p.stick(teal,[s*.016,-.119,.003],[s*.025,-.211,.026],.056,.046)
  p.tube(0xc5a977,[s*.026,-.216,.026],.049,.05,.035,[1,1,1],[.075,0,0])
  p.round(skin,[s*.028,-.265,.033],[.048,.055,.047])
  p.round(0xc88861,[s*.01,-.257,.058],[.023,.043,.023])
  return p.finish()
}
function leg(s:number) {
  const p=new Part()
  p.round(0x3e6774,[s*.006,-.097,0],[.081,.149,.099])
  p.round(0x42616d,[s*.006,-.265,.003],[.068,.113,.079],[.04,0,0])
  p.tube(0x544032,[s*.006,-.342,.009],.072,.061,.112,[1,1,1.06])
  p.tube(0x8b6951,[s*.006,-.307,.009],.078,.077,.037)
  p.round(0x664837,[s*.006,-.401,.041],[.077,.063,.116])
  p.round(0x42382e,[s*.006,-.441,.047],[.079,.025,.114])
  return p.finish()
}

function gooseBody(){
  const p=new Part()
  p.round(0xe9e7d4,[0,.215,-.028],[.129,.123,.205],[-.12,0,0])
  p.round(0xd6d9ca,[0,.224,-.191],[.072,.062,.119],[.24,0,0])
  for(const s of [-1,1]){
    p.round(0xf4edda,[s*.091,.231,-.057],[.059,.082,.162],[.13,.06*s,-.03*s])
    p.round(0xd3d3c2,[s*.109,.234,-.144],[.037,.048,.094],[.25,-s*.13,0])
  }
  return p.finish()
}
function gooseHead(){
  const p=new Part()
  p.stick(0xeae9d8,[0,-.011,-.025],[0,.111,.003],.058,.041)
  p.stick(0xf1eddc,[0,.09,0],[0,.187,.021],.043,.038)
  p.round(0xf6efde,[0,.181,.037],[.061,.059,.069])
  p.round(0xe8a345,[0,.171,.107],[.041,.023,.055],[.085,0,0])
  p.round(0xc78432,[0,.159,.112],[.036,.012,.051])
  for(const s of [-1,1])p.round(0x352e2a,[s*.051,.193,.061],[.011,.013,.012])
  return p.finish()
}
function gooseFoot(){
  const p=new Part()
  p.stick(0xb7833d,[0,0,0],[0,-.087,.014],.01,.008)
  p.round(0xe5a445,[0,-.092,.038],[.027,.009,.047])
  return p.finish()
}
function sheepBody(){
  const p=new Part(), wool=0xe5dfc9
  p.round(wool,[0,.475,0],[.21,.214,.337],[.02,0,0],11)
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const z=-.215+i*.12
      p.round(i%2?0xede7d3:0xe0ddcc,[s*.124,.523,z],[.098,.129,.126],[0,0,0],7,5)
    }
    for(const z of [-.181,.181]){
      p.stick(0x5e544c,[s*.121,.341,z],[s*.137,.043,z+.009],.038,.024)
      p.round(0x49463d,[s*.139,.038,z+.016],[.036,.035,.046])
      p.round(0xd9d6c3,[s*.123,.328,z],[.058,.083,.066])
    }
  }
  p.round(0xe1dece,[0,.48,-.316],[.066,.102,.06],[-.27,0,0])
  return p.finish()
}
function sheepHead(){
  const p=new Part()
  p.round(0x57564e,[0,0,.053],[.108,.12,.12],[-.25,0,0])
  p.round(0x57544b,[0,-.056,.15],[.077,.072,.092],[-.12,0,0])
  p.round(0x423f39,[0,-.052,.223],[.055,.035,.025])
  p.round(0xefe8d4,[0,.087,.034],[.135,.084,.126])
  for(const s of [-1,1]){
    p.round(0x645c54,[s*.112,.052,.045],[.094,.034,.042],[0,s*.08,s*-.27])
    p.round(0x292924,[s*.093,.031,.129],[.017,.016,.017])
    p.round(0xeeeece,[s*.098,.036,.137],[.006,.006,.004])
  }
  return p.finish()
}

function rigid(geo:T.BufferGeometry){
  const m=new T.Mesh(geo,material);m.castShadow=m.receiveShadow=true
  return m
}
function instances(geo:T.BufferGeometry,count:number){
  const m=new T.InstancedMesh(geo,material,count)
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.castShadow=m.receiveShadow=true
  // Bodies move across the map. The origin bounds of a newly constructed
  // instanced mesh would otherwise clip the flock after an extended walk.
  m.frustumCulled=false
  return m
}
function approachAngle(current:number,target:number,blend:number){
  return current+Math.atan2(Math.sin(target-current),Math.cos(target-current))*blend
}

export function createActors(ground:(x:number,z:number)=>number,sheepSpots:Spot[]) {
  const root=new T.Group()
  root.name='Traveler and animals'
  root.userData.keep=true
  const player=new T.Group(),costume=new T.Group()
  player.name='Traveler';player.add(costume);root.add(player)
  costume.add(rigid(travelerBody()))
  const arms:T.Mesh[]=[],legs:T.Mesh[]=[]
  for(const s of [-1,1]){
    const sleeve=rigid(arm(s)),trousers=rigid(leg(s))
    sleeve.position.set(s*.186,.929,-.003)
    trousers.position.set(s*.083,.466,0)
    costume.add(sleeve,trousers);arms.push(sleeve);legs.push(trousers)
  }
  const birds=Array.from({length:4},(_,i)=>({x:0,z:0,angle:0,stride:i*2,speed:0,scale:[1.23,1.09,1.26,1.12][i]}))
  const bodies=instances(gooseBody(),4),heads=instances(gooseHead(),4),feet=instances(gooseFoot(),8)
  bodies.name='Geese';root.add(bodies,heads,feet)
  const ewes=instances(sheepBody(),sheepSpots.length),muzzles=instances(sheepHead(),sheepSpots.length)
  ewes.name='Grazing sheep'
  if(sheepSpots.length)root.add(ewes,muzzles)

  const joint=new T.Object3D(),parent=new T.Matrix4(),combined=new T.Matrix4()
  const sample=new T.Vector2(), across=new T.Vector2(),trailStart=new T.Vector2(),delta=new T.Vector3()
  const path:T.Vector2[]=[]
  let following=false
  let moving=0, stride=0, motion=0, targetTurn=.29
  function traceAt(distance:number){
    let previous=trailStart.set(player.position.x,player.position.z)
    for(const knot of path){
      const segment=previous.distanceTo(knot)
      if(segment>=distance && segment>0){
        across.set((knot.y-previous.y)/segment,(previous.x-knot.x)/segment)
        return sample.copy(previous).lerp(knot,distance/segment)
      }
      distance-=segment;previous=knot
    }
    return sample.copy(previous)
  }
  function safe(x:number,z:number){const y=ground(x,z);return Number.isFinite(y)&&y>.10}

  // Instance matrices are local to each body. Wings, fleece, costume stitching
  // and straw-hat details remain baked inside the corresponding rigid segment.
  function place(x:number,y:number,z:number,angle:number,scale:number,pitch=0,roll=0){
    joint.position.set(x,y,z);joint.rotation.set(pitch,angle,roll,'YXZ');joint.scale.setScalar(scale)
    joint.updateMatrix();parent.copy(joint.matrix)
  }
  function pivot(mesh:T.InstancedMesh,index:number,x:number,y:number,z:number,rx:number,ry:number,rz=0){
    joint.position.set(x,y,z);joint.rotation.set(rx,ry,rz,'YXZ');joint.scale.setScalar(1)
    joint.updateMatrix();combined.multiplyMatrices(parent,joint.matrix);mesh.setMatrixAt(index,combined)
  }

  function reset(x:number,z:number,gather?:[number,number]){
    following=false
    player.position.set(x,ground(x,z),z);player.rotation.set(0,.29,0)
    targetTurn=player.rotation.y;moving=0;stride=0;motion=0
    path.length=0
    // Lay a short virtual trail back along the shoreline for a stationary flock.
    const dir=safe(x-1.75,z)?-1:1
    for(let i=0;i<68;i++){
      const last=path[path.length-1]
      const tx=x+dir*i*.09
      path.push(safe(tx,z)?new T.Vector2(tx,z):new T.Vector2(last?.x??x,last?.y??z))
    }
    birds.forEach((bird,i)=>{
      const target=traceAt(.93+i*.45)
      const side=i%2===1?-.24:.22
      const x=target.x+across.x*side,z=target.y+across.y*side
      if(safe(x,z)){bird.x=x;bird.z=z}
      else {bird.x=target.x;bird.z=target.y}
      if(gather){
        const gx=gather[0]+(i%2-.5)*.71+(i>1?.33:0),gz=gather[1]+(i>1?-.53:.14)
        if(safe(gx,gz)){bird.x=gx;bird.z=gz}
      }
      bird.speed=0;bird.angle=-dir*Math.PI*.5+i*.14;bird.stride=i*1.76
    })
    update(0,0)
  }
  function move(dx:number,dz:number){
    delta.set(0,0,0)
    if(!Number.isFinite(dx+dz)||!(dx||dz))return delta
    const {x,y,z}=player.position
    // Test each small step so a larger command cannot jump across the stream.
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.15))
    for(let i=0;i<steps;i++){
      const px=player.position.x,pz=player.position.z,sx=dx/steps,sz=dz/steps
      if(safe(px+sx,pz+sz))player.position.set(px+sx,0,pz+sz)
      else if(safe(px+sx,pz)&&sx)player.position.x+=sx
      else if(safe(px,pz+sz)&&sz)player.position.z+=sz
      else break
      if(!path.length||Math.hypot(player.position.x-path[0].x,player.position.z-path[0].y)>.087){
        path.unshift(new T.Vector2(player.position.x,player.position.z))
        if(path.length>75)path.pop()
      }
    }
    player.position.y=ground(player.position.x,player.position.z)
    delta.set(player.position.x-x,player.position.y-y,player.position.z-z)
    const dist=Math.hypot(delta.x,delta.z)
    if(dist>0){following=true;targetTurn=Math.atan2(delta.x,delta.z);moving+=dist}
    return delta
  }

  function update(dt:number,t:number){
    const damping=1-Math.exp(-dt*12)
    player.rotation.y=approachAngle(player.rotation.y,targetTurn,damping)
    motion+=(Math.min(1,moving/Math.max(.001,dt*1.7))-motion)*damping
    stride+=moving*4.8
    const swing=Math.sin(stride)*motion
    costume.position.y=(.015+.03*Math.abs(Math.cos(stride)))*motion+Math.sin(t*1.7)*.005
    costume.rotation.z=swing*.022
    arms[0].rotation.x=swing*.61-.065;arms[1].rotation.x=-swing*.61-.065
    legs[0].rotation.x=-swing*.63;legs[1].rotation.x=swing*.63
    moving=0

    for(let i=0;i<birds.length;i++){
      const bird=birds[i],target=traceAt(.87+i*.47)
      const lateral=i%2===1?-.23:.23
      const offsetX=target.x+across.x*lateral,offsetZ=target.y+across.y*lateral
      const onLand=safe(offsetX,offsetZ)
      const gx=onLand?offsetX:target.x,gz=onLand?offsetZ:target.y
      const dx=gx-bird.x,dz=gz-bird.z,dist=Math.hypot(dx,dz)
      let step=0
      if(following&&dt>0&&dist>.045){
        step=Math.min(dist,dt*Math.min(3.75,dist*2.8+.12))
        const nx=bird.x+dx/dist*step,nz=bird.z+dz/dist*step
        if(safe(nx,nz)){bird.x=nx;bird.z=nz}
        else if(safe(nx,bird.z)) bird.x=nx
        else if(safe(bird.x,nz)) bird.z=nz
        else step=0
        if(step)bird.angle=approachAngle(bird.angle,Math.atan2(dx,dz),1-Math.exp(-8*dt))
      }
      bird.speed+=(Math.min(1,step/Math.max(.001,dt*.78))-bird.speed)*damping
      bird.stride+=step*12
      const bob=Math.abs(Math.sin(bird.stride))*.022*bird.speed
      const base=ground(bird.x,bird.z)
      place(bird.x,base+bob,bird.z,bird.angle,bird.scale,0,.045*Math.cos(bird.stride)*bird.speed)
      bodies.setMatrixAt(i,parent)
      const peck=(.5+.5*Math.sin(t*.59+i*2.9))**12
      pivot(heads,i,0,.275,.081,-.105+peck*.61*(1-bird.speed)+Math.sin(bird.stride)*.095*bird.speed,Math.sin(t*1.4+i)*.16)
      for(let foot=0;foot<2;foot++){
        const turn=(foot===0?-1:1)*Math.sin(bird.stride)*bird.speed
        pivot(feet,i*2+foot,foot===0?-.053:.053,.107+Math.max(0,turn)*.022,-.014,turn*.66,0)
      }
    }
    for(let i=0;i<sheepSpots.length;i++){
      const [x,z]=sheepSpots[i],scale=.92+.09*Math.sin(i*15)
      place(x,ground(x,z)+Math.sin(t*1.9+i)*.003,z,i*2.45+.7,scale)
      ewes.setMatrixAt(i,parent)
      const grazing=.5+.5*Math.sin(t*.52+i*1.87)
      pivot(muzzles,i,0,.555,.242,.055+grazing*.83,Math.sin(t*.46+i)*.27)
    }
    for(const m of [bodies,heads,feet,ewes,muzzles])m.instanceMatrix.needsUpdate=true
  }
  reset(0,0)
  return {root,reset,move,update,position:()=>player.position.toArray(),flock:()=>birds.map(b=>[b.x,b.z])}
}
