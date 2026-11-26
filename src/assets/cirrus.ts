import * as T from 'three'
import {random} from '../geometry'

let brush:T.CanvasTexture|undefined
/** An azimuthal wash of wind-sheared cloud. Transparent brush tails cross the wrap seam. */
export function cirrus(){
  if(brush)return brush
  const c=document.createElement('canvas')
  c.width=1024;c.height=256
  const ctx=c.getContext('2d')!,r=random(57199)
  ctx.fillStyle='#000';ctx.fillRect(0,0,c.width,c.height)
  for(let i=0;i<101;i++){
    const x=r()*1024,y=9+r()**1.24*226,len=15+69*r(),height=3+r()*12
    const slope=(r()-.46)*.35,curl=(r()-.4)*13
    const n=3+Math.floor(r()*7)
    for(let j=0;j<n;j++){
      const xx=x+(r()-.5)*len*.42,yy=y+j*height*.29+(r()-.5)*1.5
      const w=len*(.34+1.02*r()),h=height*(.10+r()*.34)
      const amount=30+r()*83+(j===1?32:0)
      ctx.fillStyle='rgb('+Math.round(amount)+','+Math.round(amount*(.41+.50*r()))+',0)'
      for(const ox of [-1024,0,1024]){
        ctx.save();ctx.translate(xx+ox,yy)
        ctx.beginPath();ctx.moveTo(-w*.53,-slope*w*.53)
        ctx.bezierCurveTo(-w*.22,-slope*w*.22+curl, w*.21,slope*w*.21-curl*.63,w*.53,slope*w*.53)
        ctx.bezierCurveTo(w*.19,w*slope*.19-curl*.71+h, -w*.22,-slope*w*.22+curl+h*1.40,-w*.53,-slope*w*.53)
        ctx.fill();ctx.restore()
      }
    }
  }
  brush=new T.CanvasTexture(c);brush.wrapS=T.RepeatWrapping;brush.colorSpace=T.NoColorSpace
  return brush
}
