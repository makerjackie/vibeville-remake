import * as T from 'three'
import {blueHouse,barn,cottage,windmill} from './assets/buildings'
import {cragArch} from './assets/crags'
import {dock,cart,urn,barrel,lantern,fruitBasket,bannerLine,stoneBridge,dryingRack,dyePavilion,spiralTower} from './assets/harbor'
import {height,creek} from './landscape'
import {put,mesh,random} from './geometry'
import type {Footprint} from './dressing'

function stairway(root:T.Group,a:[number,number],b:[number,number],steps:number,width:number){
  const r=random(381),len=Math.hypot(b[0]-a[0],b[1]-a[1]),axis=Math.atan2(b[0]-a[0],b[1]-a[1])
  const stone=new T.MeshStandardMaterial({color:'#bdbba5',roughness:1})
  const dark=new T.MeshStandardMaterial({color:'#969c90',roughness:1})
  const box=new T.BoxGeometry()
  for(let i=0;i<steps;i++){
    const k=(i+.5)/steps,x=a[0]+k*(b[0]-a[0]),z=a[1]+k*(b[1]-a[1]),y=height('saffron',x,z)+.1
    const rung=new T.Group();put(root,rung,x,y,z,axis)
    const block=mesh(box,dark,0,-.16,0);block.scale.set(width,.35,len/steps+.04);rung.add(block)
    const widths=[.27+r()*.08,.31+r()*.07];widths.push(1-widths[0]-widths[1])
    let edge=-width/2
    for(const w of widths){const m=mesh(box,stone,edge+w*width/2,.033,0);m.scale.set(w*width-.012,.08,len/steps-.012);rung.add(m);edge+=w*width}
  }
}
export function saffronSettlement(root:T.Group){
  const zones:Footprint[]=[]
  function place(obj:T.Group,x:number,z:number,angle=0,scale=1,radii?:[number,number],dy=-.04){
    if(radii)zones.push({x,z,rx:radii[0],rz:radii[1]})
    return put(root,obj,x,height('saffron',x,z)+dy,z,angle,scale)
  }
  place(cragArch(),-17.7,-12.8,.39,1.62,[8.7,4.1],-.14).scale.x*=.92
  place(blueHouse(),-8.8,-.85,-.08,.96,[2.1,2.5])
  place(windmill(),-2.6,-6.25,.19,1.05,[2.05,2.38])
  place(cottage({wall:'#b95c44',roof:'#356465',awning:false}),3.25,-1.85,.14,1.20,[2.6,2.4])
  place(cottage(),2.08,5.04,-.54,1.12,[2.6,2.35])
  place(cottage({wall:'#d28359',roof:'#b8553d'}),7.55,2.0,.42,.95,[2.35,2.16])
  place(barn(),-1.63,.98,.02,1.16,[2.9,1.5])
  place(barn(),1.35,-11.6,-.28,.87,[2.3,1.3])
  place(cottage({roof:'#ad5535',awning:false}),-8.8,-14.2,-.30,.71,[1.4,1.55])
  place(bannerLine(6.70),-1.32,3.47,.06,1.02)
  place(bannerLine(4.2),5.5,4.49,.39,.85)
  place(bannerLine(3.5),4.3,-.12,-.14,.76)
  place(dyePavilion(),7.55,7.20,-.17,1.04,[2.68,1.85])
  place(spiralTower(),11.45,1.2,-.1,1.16,[2.0,1.7])
  const dyes=['#d9a32e','#a93337','#384c82']
  for(let i=0;i<6;i++){
    const x=11.95+i*1.61,z=9.25+i*.32+.37*Math.sin(i*1.1)
    const frame=place(dryingRack(dyes[i%3]),x,z,-.15+i*.024,1,[.85,2.85]);frame.scale.z*=1.52
  }
  const bridgeX=creek(5.55)
  put(root,stoneBridge(6.30),bridgeX,.12,5.55,-.10)
  stairway(root,[-3.74,4.39],[-4.77,-.84],18,1.43)
  stairway(root,[-4.77,-.84],[-2.52,-4.72],14,1.43)
  stairway(root,[-8.50,1.63],[-8.85,3.05],6,1.10)
  place(cart(),-1.65,7.28,1.33,.93,[.8,1.1])
  place(lantern(),-.96,8.93,-.15,.94)
  place(lantern(),-2.89,5.45,0,.82)
  place(lantern(),-7.97,3.92,-.12,.88)
  place(lantern(),-3.98,-2.22,.3,.92)
  place(fruitBasket(),2.36,7.35,.41,1)
  place(fruitBasket(),2.88,7.31,-.24,.72)
  place(barrel(),-.71,1.90,.2,.94)
  place(urn(),4.48,7.34,.06,1.42)
  place(barrel(),7.42,4.77,.06,.81)
  const harbor={x:-.47,z:10.24,angle:-.16}
  put(root,dock(),harbor.x,.01,harbor.z,harbor.angle,1.02)
  const torch=(x:number,z:number,h:number)=>new T.Vector3(x,height('saffron',x,z)+h,z)
  return {zones,harbor,boatAt:[.23,16.4,.24] as const,sheepSpots:[[-16,2.5],[-15.9,3.9],[-17.65,5.25],[-16.9,1.3]] as [number,number][],extraLights:[torch(-3.5,-5.05,1.7),torch(1.9,6.99,1.45),torch(11.45,1.2,3.8)],bridgeX}
}
