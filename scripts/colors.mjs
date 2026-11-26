// Compare decoded sRGB pixels at native resolution. Each frame has equal weight.
import {execFileSync} from 'node:child_process'
import {readdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'

const keys=(await readdir('refs')).filter(f=>/^(saffron|tern)_t\d+\.jpg$/.test(f)).sort()
const rounds={reference:'refs',run2:'shots/run2',run3:'shots'}
function measure(file){
  const [w,h]=execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=width,height','-of','csv=p=0',file],{encoding:'utf8'}).trim().split(',').map(Number)
  const rgb=execFileSync('ffmpeg',['-v','error','-i',file,'-frames:v','1','-pix_fmt','rgb24','-f','rawvideo','pipe:1'],{maxBuffer:w*h*3+4096})
  function region(x0,y0,x1,y1){
    let s=0,value=0,luma=0,n=0
    const bins=new Uint32Array(256)
    for(let y=Math.floor(y0*h);y<Math.floor(y1*h);y++)for(let x=Math.floor(x0*w);x<Math.floor(x1*w);x++){
      const i=3*(y*w+x),r=rgb[i],g=rgb[i+1],b=rgb[i+2]
      const hi=Math.max(r,g,b),lo=Math.min(r,g,b),brightness=.2126*r+.7152*g+.0722*b
      s+=hi?(hi-lo)/hi:0;value+=hi;luma+=brightness;n++
      bins[Math.round(brightness)]++
    }
    const quantile=p=>{let sum=0;for(let i=0;i<bins.length;i++){sum+=bins[i];if(sum>=n*p)return i}}
    return {saturation:s/n*100,value:value/n/255*100,luma:luma/n/255*100,contrast:(quantile(.9)-quantile(.1))/255*100}
  }
  return {full:region(0,0,1,1),middle:region(.05,.25,.95,.68)}
}
const frames=[]
for(const file of keys){
  const key=file.slice(0,-4)
  const time=key==='saffron_t15'?'dusk':/^saffron_t(18|21|24)$/.test(key)?'night':'day'
  const result={key,time}
  for(const [label,folder] of Object.entries(rounds))result[label]=measure(join(folder,file))
  frames.push(result)
}
const average={}
for(const time of ['day','dusk','night']){
  const group=frames.filter(f=>f.time===time)
  average[time]={}
  for(const label of Object.keys(rounds)){
    const mean={}
    for(const crop of ['full','middle']){
      mean[crop]={}
      for(const metric of Object.keys(group[0][label][crop])){
        mean[crop][metric]=group.reduce((sum,f)=>sum+f[label][crop][metric],0)/group.length
      }
    }
    average[time][label]=mean
  }
}
const report={
  method:"Per-pixel HSV saturation and value, Rec.709 luma Y' and P90–P10 luma contrast, all on a 0–100 scale. Middle covers x=5–95%, y=25–68%. Means weight each native-resolution frame equally.",
  average,frames
}
await writeFile('shots/color.json',JSON.stringify(report,(_key,x)=>typeof x==='number'?Number(x.toFixed(2)):x,2)+'\n')
console.table(Object.entries(average.day).map(([source,{full,middle}])=>({source,S:full.saturation.toFixed(2),Y:full.luma.toFixed(2),midS:middle.saturation.toFixed(2),midY:middle.luma.toFixed(2),midContrast:middle.contrast.toFixed(2)})))
