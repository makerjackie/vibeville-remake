// Small painted swatches. UVs run along the warp on cloth and along the grain on boards.
import * as THREE from 'three';

export type Finish = 'plain' | 'timber' | 'stone' | 'stripe' | 'brocade' | 'shingle' | 'sail' | 'dye';
const materials = new Map<string, THREE.MeshStandardMaterial>();
const swatches = new Map<Finish, THREE.Texture>();

function weave(sheet: HTMLCanvasElement, key: Finish) {
  const ctx = sheet.getContext('2d')!;
  const size = sheet.width;
  let seed = 739;
  const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223 | 0) >>> 0) / 4294967296;
  const rect = (color:string, x:number, y:number, w:number, h:number) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const line = (color:string, width:number, points:number[][]) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    points.forEach(([x,y], i) => i === 0 ? ctx.moveTo(x,y) : ctx.lineTo(x,y));
    ctx.stroke();
  };
  rect('#fff',0,0,size,size);
  if (key === 'timber') {
    rect('#f6efdf',0,0,size,size);
    for (let i=0; i<235; i++) {
      const x=rand()*270-14, y=rand()*256;
      const length=rand()*110+5, swing=rand()*2.3;
      line(`rgba(72,50,35,${rand()*0.19+0.025})`,rand()*1.9+0.3,[[x,y],[x+length*.3,y+swing],[x+length*.72,y+swing*.8],[x+length,y]]);
    }
    for (let i=0; i<6; i++) {
      const x=rand()*256, y=rand()*256;
      for(let ring=1; ring<=3; ring++) {
        ctx.beginPath();
        ctx.ellipse(x,y,ring*3.7,ring*.9,-.015,0,Math.PI*2);
        ctx.lineWidth=.8;
        ctx.strokeStyle='rgba(86,60,36,.23)';
        ctx.stroke();
      }
    }
  } else if (key === 'stone') {
    for(let i=0;i<1100;i++) {
      const x=rand()*256, y=rand()*256, length=1+rand()*22;
      line(`rgba(56,65,62,${.02+rand()*.13})`,.6+rand()*2.7,[[x,y],[x+length*.45,y-.4],[x+length,y+rand()*1.4]]);
    }
  } else if (key === 'shingle') {
    for(let row=0; row<8; row++){
      for(let col=-1;col<8;col++){
        const x=col*35+((row%2)*18), y=row*32;
        const v=Math.floor(177+rand()*63);
        rect(`rgb(${v},${v-5},${v-13})`,x,y,35,32);
        rect('rgba(40,28,17,.16)',x+1,y,1,31);
        rect('rgba(40,28,17,.17)',x,y+30,35,2);
        for(let j=0;j<8;j++)rect('rgba(62,48,37,.09)',x+rand()*35,y+rand()*16,1+rand(),3+rand()*12);
      }
    }
  } else if (key === 'dye') {
    for (let i=0;i<14;i++) {
      ctx.beginPath();
      ctx.ellipse(126,137,13+i*9,7+i*7.1,-.18,rand()*.6+1.2,Math.PI*2+.8);
      ctx.lineWidth=1+rand()*3;
      ctx.strokeStyle=i%3===0?'rgba(65,31,23,.19)':'rgba(115,94,62,.1)';
      ctx.stroke();
    }
  } else {
    const brocade = key==='brocade';
    rect(brocade?'#e8dfcc':'#f8df9f',0,0,256,256);
    ctx.globalCompositeOperation='multiply';
    for(let i=0;i<900;i++){
      const x=rand()*256,y=rand()*256;
      rect(`rgba(114,83,53,${rand()*.085})`,x,y,rand()*15+1,rand()*2+.4);
    }
    ctx.globalCompositeOperation='source-over';
    if(brocade) {
      // Gray ground takes the vertex tint. The gold ink is added via the alpha channel below.
      const pixels = ctx.getImageData(0,0,256,256);
      for (let i=0; i<pixels.data.length; i+=4) pixels.data[i+3]=0;
      ctx.putImageData(pixels,0,0);
      const ink='#ead39c';
      for (const y of [6,10,25,231,246,250]) rect(ink,0,y,256,y===6||y===250?3:1.5);
      for (let x=-8;x<270;x+=16) {
        for(const y of [17,239]) line(ink,1.4,[[x-6,y],[x,y-4],[x+6,y],[x,y+4],[x-6,y]]);
      }
      for(let row=0;row<3;row++) for(let col=0;col<3;col++){
        const x=(row%2?0:43)+col*86, y=61+row*70;
        ctx.beginPath();ctx.arc(x,y,3,0,Math.PI*2);ctx.fillStyle=ink;ctx.fill();
        for(let r=0;r<8;r++){
          const a=r*Math.PI/4, cs=Math.cos(a), sn=Math.sin(a);
          line(ink,1.4,[[x+cs*5,y+sn*5],[x+cs*9,y+sn*9]]);
        }
      }
    } else if(key==='stripe') {
      for(const x of [14,100,186]){
        rect('#ae4735',x,0,5.4,256);
        rect('#c86c45',x+8,0,1.3,256);
        for(let y=-8;y<270;y+=24){
          line('#c09351',1.4,[[x+42,y-2.5],[x+46.5,y],[x+42,y+2.5],[x+37.5,y],[x+42,y-2.5]]);
        }
      }
    } else {
      for(const y of [22,141,234]){
        rect('#a74632',0,y,256,y===141?11:3.2);
        rect('#af5739',0,y+14,256,1.8);
      }
      for(let x=-4;x<270;x+=17)line('#c49a58',1.25,[[x,161],[x+2.2,165],[x,169],[x-2.2,165],[x,161]]);
    }
  }
}

function paintedTexture(finish:Finish, tint?:string) {
  if (!tint && swatches.has(finish)) return swatches.get(finish)!;
  const sheet=document.createElement('canvas');
  sheet.width=sheet.height=256;
  weave(sheet,finish);
  if(tint){
    const ctx=sheet.getContext('2d')!;
    ctx.globalCompositeOperation='destination-over';
    const bg=ctx.createLinearGradient(0,0,256,0);
    const linear = new THREE.Color(tint);
    for(let i=0;i<=16;i++){
      const shade=.83 + .19*Math.sin(i*1.46) + .04*Math.cos(i*2.37);
      bg.addColorStop(i/16,'#'+linear.clone().multiplyScalar(shade).getHexString());
    }
    ctx.fillStyle=bg;ctx.fillRect(0,0,256,256);
    ctx.globalCompositeOperation='source-over';
    for(let i=0;i<256;i+=3){
      ctx.fillStyle=i%2?'rgba(55,32,25,.045)':'rgba(253,238,180,.055)';
      ctx.fillRect(0,i,256,1);
    }
  }
  const tex=new THREE.CanvasTexture(sheet);
  tex.colorSpace=THREE.SRGBColorSpace;
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.anisotropy=4;
  if(!tint)swatches.set(finish,tex);
  return tex;
}

export function finishMaterial(finish:Finish='plain', tint?:string) {
  const key=finish+(tint??'');
  let mat=materials.get(key);
  if(!mat){
    mat=new THREE.MeshStandardMaterial({
      color:0xffffff, vertexColors:true, side:THREE.DoubleSide,
      flatShading:true, roughness:finish==='dye'?.38:.91,
      map:finish==='plain'?null:paintedTexture(finish,tint),
    });
    materials.set(key,mat);
  }
  return mat;
}
