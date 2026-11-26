import baseStyles from '../src/site/base.css?raw'
import sunMark from '../public/sun.svg?raw'
import hudStyles from '../src/style.css?raw'

const encodeJpeg=canvas=>new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.94))

export async function photograph(doc,api){
  const view=api.framebuffer()
  const photo=document.createElement('canvas')
  photo.width=view.width;photo.height=view.height
  const ctx=photo.getContext('2d')
  ctx.drawImage(view,0,0)
  // Rasterize the live HTML overlay with its own CSS and actual selected values.
  const body=doc.createElement('body')
  body.lang=doc.documentElement.lang
  body.dataset.time=doc.body.dataset.time
  body.innerHTML='<style></style>'+doc.querySelector('#hud').outerHTML
  const logo=body.querySelector('.brand img')
  logo.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(sunMark)
  body.querySelector('style').textContent=hudStyles.replace("@import './site/base.css';",baseStyles)+'body{background:transparent}#hud{position:absolute}'
  for(const select of body.querySelectorAll('select')){
    for(const option of select.options)option.toggleAttribute('selected',option.value===doc.getElementById(select.id).value)
  }
  const markup=new XMLSerializer().serializeToString(body)
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+photo.width+'" height="'+photo.height+'"><foreignObject width="100%" height="100%">'+markup+'</foreignObject></svg>'
  const hud=new Image();hud.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
  await hud.decode();ctx.drawImage(hud,0,0)
  return encodeJpeg(photo)
}
