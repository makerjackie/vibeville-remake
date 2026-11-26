import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'

// This transport only accepts frames for this job from a same-machine Vite QA page.
export async function runInLocalTab({keys,performanceRun,out,compare}){
  const origin='http://127.0.0.1:5288',token=randomUUID(),results=[]
  const settled=Promise.withResolvers()
  let connected=false
  let timer=setTimeout(()=>settled.reject(Error('No local capture window connected in 60 seconds')),60000)
  const frames=performanceRun?keys:[...keys,...(keys.includes('tern_t10')?['tern_night']:[])]
  const server=createServer(async(req,res)=>{
    if(req.headers.origin!==origin||req.headers.host!=='127.0.0.1:5299'){res.writeHead(403).end();return}
    res.setHeader('Access-Control-Allow-Origin',origin)
    res.setHeader('Cache-Control','no-store')
    const respond=(code,value='')=>{res.writeHead(code).end(value)}
    try{
      if(req.method==='GET'&&req.url==='/job'){
        if(!connected){
          connected=true;clearTimeout(timer)
          timer=setTimeout(()=>settled.reject(Error('Capture window did not finish rendering')),performanceRun?480000:180000)
        }
        respond(200,JSON.stringify({token,frames,performanceRun}));return
      }
      const parts=req.url.split('/')
      const [,action,id,key]=parts
      if(req.method==='OPTIONS' && id===token && action==='image' && frames.includes(key)){
        res.setHeader('Access-Control-Allow-Methods','POST')
        res.setHeader('Access-Control-Allow-Headers','Content-Type')
        respond(204);return
      }
      if(req.method!=='POST'||id!==token){respond(404);return}
      const chunks=[]
      let size=0
      for await(const chunk of req){size+=chunk.length;if(size>12*1024*1024)throw Error('Oversized capture');chunks.push(chunk)}
      const body=Buffer.concat(chunks)
      if(action==='error')throw Error(body.toString().slice(0,3000))
      if(!frames.includes(key))throw Error('Unexpected camera key')
      if(action==='image'&&!performanceRun){
        if(body[0]!==255||body[1]!==216)throw Error('Expected a JPEG frame')
        await writeFile(join(out,key+'.jpg'),body)
        if(key!=='tern_night')compare(key)
      }else if(action==='stats'){
        const stats=JSON.parse(body)
        if(!stats.renderer||/SwiftShader|llvmpipe|unknown/i.test(stats.renderer))throw Error('Hardware WebGL required: '+stats.renderer)
        if(key!==frames[results.length])throw Error('Frame order mismatch')
        results.push({key,...stats,capture:'local Chrome tab'})
        console.log(key,Math.round(stats.fps)+' fps',stats.calls+' calls',stats.renderer)
        if(results.length===frames.length){
          await writeFile(join(out,performanceRun?'performance.json':'capture.json'),JSON.stringify(results,null,2)+'\n')
          settled.resolve()
        }
      }else{respond(404);return}
      respond(200)
    }catch(error){respond(400,error.message);settled.reject(error)}
  })
  server.on('error',settled.reject)
  server.listen(5299,'127.0.0.1',()=>console.log('Capture window: '+origin+'/scripts/capture.html'))
  try{await settled.promise}finally{clearTimeout(timer);server.close()}
}
