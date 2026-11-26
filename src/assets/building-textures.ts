import * as THREE from 'three'

type Surface = 'shingles' | 'boards' | 'stone' | 'plaster' | 'wood' | 'canvas'
const textures = new Map<string, THREE.CanvasTexture>()

// Each surface has its own repeatable illustration. Stroke spacing is in texture pixels.
export function paintedSurface(surface: Surface, pigment: string): THREE.CanvasTexture {
  const key = surface + pigment
  const existing = textures.get(key)
  if (existing) return existing
  const canvas = document.createElement('canvas')
  const size = canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')!
  let seed = [...key].reduce((n, c) => Math.imul(n, 31) + c.charCodeAt(0), 42)
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
  const c = new THREE.Color(pigment).convertLinearToSRGB()
  const rgb = (value: number, warm = 0) => `rgb(${Math.min(255,c.r * 255 * value + warm)},${Math.min(255,c.g * 255 * value + warm * .53)},${Math.min(255,c.b * 255 * value)})`
  const stroke = (x: number, y: number, w: number, rise: number, color: string, thickness: number) => {
    ctx.strokeStyle = color; ctx.lineWidth = thickness
    ctx.beginPath(); ctx.moveTo(x,y); ctx.quadraticCurveTo(x+w*.55,y+rise-1,x+w,y+rise); ctx.stroke()
  }
  ctx.fillStyle = pigment; ctx.fillRect(0,0,size,size)
  if (surface === 'shingles') {
    // Layer the rows from eave to ridge; the curved lower edge is the exposed tile.
    const w = 64, step = 49, h = 76
    for (let row = 11; row >= -2; row--) {
      for (let col = -2; col <= 9; col++) {
        const x = w * (col + (row % 2) / 2), y = row * 512 / 10
        const val = .88 + random() * .27
        ctx.fillStyle = rgb(val, random() * 5)
        ctx.beginPath(); ctx.moveTo(x+1,y)
        ctx.lineTo(x+w-1,y); ctx.lineTo(x+w-1,y+h-13)
        ctx.quadraticCurveTo(x+w*.83,y+h-1,x+w*.52,y+h+1)
        ctx.quadraticCurveTo(x+w*.24,y+h,x+1,y+h-13); ctx.closePath(); ctx.fill()
        ctx.strokeStyle = rgb(.6); ctx.lineWidth=2.1; ctx.stroke()
        ctx.beginPath(); ctx.moveTo(x+3,y+step+5); ctx.lineTo(x+3,y+h-14)
        ctx.quadraticCurveTo(x+w*.28,y+h-1,x+w*.5,y+h-2)
        ctx.quadraticCurveTo(x+w*.8,y+h-3,x+w-4,y+h-16)
        ctx.strokeStyle = rgb(val*1.16,3); ctx.lineWidth=2; ctx.stroke()
        for(let i=0;i<8;i++) {
          const p=x+6+random()*(w-19), q=y+17+random()*34
          stroke(p,q,1+random()*4,9+random()*8,random()>.5?'#ffffff15':'#23323a19',1+random()*2)
        }
      }
    }
  } else if (surface === 'stone') {
    ctx.fillStyle = rgb(.62); ctx.fillRect(0,0,size,size)
    const h=64, w=100
    for(let j=-1;j<9;j++) for(let i=-2;i<7;i++){
      const x=i*w+((j%2)*w*.49), y=j*h
      const v=.85+random()*.3
      ctx.beginPath(); ctx.moveTo(x+5,y+9); ctx.lineTo(x+12,y+3);ctx.lineTo(x+w-10,y+3)
      ctx.lineTo(x+w-4,y+9);ctx.lineTo(x+w-3,y+h-10);ctx.lineTo(x+w-12,y+h-3)
      ctx.lineTo(x+9,y+h-3);ctx.lineTo(x+3,y+h-11);ctx.closePath()
      ctx.fillStyle=rgb(v,random()*6);ctx.fill()
      stroke(x+11,y+5,w-25,0,rgb(v*1.15),3)
      for(let n=0;n<8;n++)stroke(x+10+random()*60,y+9+random()*36,8+random()*13,-2,rgb(v*.96),4)
    }
  } else if(surface === 'boards' || surface === 'wood') {
    const rows=surface==='wood'?5:14, h=size/rows
    for(let i=0;i<rows;i++){
      const y=i*h, v=.85+random()*.24
      ctx.fillStyle=rgb(v);ctx.fillRect(0,y,512,h)
      ctx.fillStyle=rgb(.65);ctx.fillRect(0,y,512,2)
      ctx.fillStyle=rgb(v*1.16);ctx.fillRect(0,y+2,512,2)
      for(let j=0;j<48;j++)stroke(random()*size,y+4+random()*(h-8),8+random()*67,random()*2-1,rgb(v*(.91+random()*.18)),.8+random()*1.5)
      if(i%3===1) {
        const x=random()*460+20
        ctx.beginPath();ctx.ellipse(x,y+h*.58,13,2,-.04,0,Math.PI*2);ctx.strokeStyle=rgb(v*.87);ctx.stroke()
      }
    }
  } else {
    for (let i=0; i<4000; i++) {
      const x=random()*size, y=random()*size
      stroke(x,y,4+random()*19,-1-random()*4,random()>.5?'#fff4d814':'#5c534b0c',1+random()*6)
    }
    if (surface === 'canvas') {
      for(let i=0;i<size;i+=3){ctx.fillStyle='#fff3cf0c';ctx.fillRect(0,i,size,1);ctx.fillRect(i,0,1,size)}
    }
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.anisotropy = 4
  textures.set(key, texture)
  return texture
}
