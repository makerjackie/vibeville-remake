import hudStyles from '../src/style.css?raw'

const bridge='http://127.0.0.1:5299'
const frame=document.querySelector('iframe'),status=document.querySelector('[role=status]')
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const encodeJpeg=canvas=>new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.94))
const nextFrame=win=>new Promise(resolve=>win.requestAnimationFrame(resolve))
let previousJob=''
function fit(){
  const scale=Math.min(innerWidth/frame.width,(innerHeight-42)/frame.height,1)
  frame.style.transform='scale('+scale+')'
}
addEventListener('resize',fit)
async function photograph(doc,api){
  const view=api.framebuffer()
  const photo=document.createElement('canvas')
  photo.width=view.width;photo.height=view.height
  const ctx=photo.getContext('2d')
  ctx.drawImage(view,0,0)
  // Rasterize the live HTML overlay with its own CSS and actual selected values.
  const body=doc.createElement('body')
  body.dataset.time=doc.body.dataset.time
  body.innerHTML='<style></style>'+doc.querySelector('#hud').outerHTML
  body.querySelector('style').textContent=hudStyles+'body{background:transparent}#hud{position:absolute}'
  for(const select of body.querySelectorAll('select')){
    for(const option of select.options)option.toggleAttribute('selected',option.value===doc.getElementById(select.id).value)
  }
  const markup=new XMLSerializer().serializeToString(body)
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+photo.width+'" height="'+photo.height+'"><foreignObject width="100%" height="100%">'+markup+'</foreignObject></svg>'
  const hud=new Image();hud.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
  await hud.decode();ctx.drawImage(hud,0,0)
  return encodeJpeg(photo)
}
async function run(job){
  previousJob=job.token
  const post=async(action,key,data)=>{
    const res=await fetch(bridge+'/'+action+'/'+job.token+'/'+key,{method:'POST',body:data})
    if(!res.ok)throw Error(await res.text())
  }
  try{
    frame.width=job.performanceRun?1920:1728
    frame.height=job.performanceRun?1080:990
    fit()
    const loaded=new Promise(resolve=>frame.onload=resolve)
    frame.src='/?capture';await loaded
    const win=frame.contentWindow
    const api=win.__VIBEVILLE__
    if(!api)throw Error('Viewer failed to initialize')
    api.nativeResolution()
    const errors=[]
    win.addEventListener('error',e=>errors.push(e.message))
    const oldError=win.console.error.bind(win.console)
    win.console.error=(...args)=>{errors.push(args.join(' '));oldError(...args)}
    for(const key of job.frames){
      status.textContent=(job.performanceRun?'Measuring ':'Capturing ')+key
      api.setPreset(key==='tern_night'?'tern_t10':key)
      if(key==='tern_night')api.setTime('night')
      api.freeze(!job.performanceRun,2.4)
      const count=job.performanceRun?230:5
      for(let i=0;i<count;i++)await nextFrame(win)
      const stats=api.stats()
      if(!stats.renderer||/SwiftShader|llvmpipe|unknown/i.test(stats.renderer))throw Error('Hardware WebGL required: '+stats.renderer)
      if(!job.performanceRun){
        const jpg=await photograph(win.document,api)
        await post('image',key,jpg)
      }
      if(errors.length)throw Error(errors.join('\n'))
      await post('stats',key,JSON.stringify(stats))
    }
    status.textContent='Saved '+job.frames.length+' frames · '+api.stats().renderer
  }catch(error){
    status.textContent=String(error)
    await post('error','capture',String(error)).catch(()=>{})
  }
}
if(location.origin==='http://127.0.0.1:5288'){
  for(;;){
    try{
      const res=await fetch(bridge+'/job',{cache:'no-store'})
      if(res.ok){const job=await res.json();if(job.token!==previousJob)await run(job)}
    }catch{}
    await delay(1100)
  }
}
