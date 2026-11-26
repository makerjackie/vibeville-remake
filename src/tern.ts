import * as T from 'three'
import {blueHouse,barn,cottage} from './assets/buildings'
import {dock,cart,urn,barrel,lantern,fruitBasket} from './assets/harbor'
import {height} from './landscape'
import {put} from './geometry'
import type {Footprint} from './dressing'
export function ternSettlement(root:T.Group){
  const zones:Footprint[]=[]
  function place(obj:T.Group,x:number,z:number,angle=0,scale=1,radii?:[number,number]){
    if(radii)zones.push({x,z,rx:radii[0],rz:radii[1]})
    return put(root,obj,x,height('tern',x,z)-.04,z,angle,scale)
  }
  place(blueHouse(),2.9,1.8,-.49,1,[2.5,2.4])
  place(cottage(),-2.87,3.2,-.32,1.02,[2.65,2.35])
  place(cottage({wall:'#b8654b',roof:'#3f7270',awning:false}),-4.48,2.31,-.68,.62,[1.34,1.31])
  place(barn(),-7.73,-.32,.23,.98,[2.9,1.7])
  place(cart(),-2.61,6.12,1.02,.91,[1.15,.85])
  place(lantern(),.21,7.1,.1,.98)
  place(lantern(),2.11,4.4,.12,.87)
  place(fruitBasket(),3.62,4.12,.32,.86)
  place(barrel(),-4.36,5.25,-.2,1)
  place(urn(),-7.58,1.05,.2,.9)
  const harbor={x:2.05,z:9.50,angle:-.10}
  put(root,dock(),harbor.x,.025,harbor.z,harbor.angle,.92)
  return {zones,harbor,boatAt:[2.76,14.78,-.32] as const,sheepSpots:[[-.40,4.6],[-.80,3.86],[-1.29,4.45]] as [number,number][],extraLights:[] as T.Vector3[]}
}
