import * as T from 'three'
import {random} from '../geometry'

type Surface = 'woodwork' | 'meadow' | 'canopy' | 'stone' | 'mountain' | 'figure'
type LitMaterial = T.MeshLambertMaterial | T.MeshStandardMaterial
const swatches:Record<Surface,[number,number,number]> = {
  // metres per tile, pigment load and dry-brush relief
  woodwork:[2.65,.53,.14], meadow:[2.7,.90,.25], canopy:[2.1,1.08,.32],
  stone:[3.0,.87,.22], mountain:[45,.86,.19], figure:[1.18,.32,.09]
}

let sheet:T.CanvasTexture|undefined
/** Value, warm/cool pigment and bristle relief share a linear RGB tile. */
export function pigmentSheet(){
  if(sheet)return sheet
  const side=512,canvas=document.createElement('canvas')
  canvas.width=canvas.height=side
  const ctx=canvas.getContext('2d')!,r=random(17923)
  ctx.fillStyle='rgb(127,127,127)';ctx.fillRect(0,0,side,side)
  function stamp(x:number,y:number,length:number,width:number,angle:number,value:number,heat:number,load:number){
    const ends=Array.from({length:6},()=>[r()*.22,r()*.22])
    const bend=(r()-.5)*width*1.1,skew=(r()-.5)*.31
    const pad=length+width
    for(const ox of [0,x<pad?side:-side])for(const oy of [0,y<pad?side:-side]){
      if((ox&&x>pad&&x<side-pad)||(oy&&y>pad&&y<side-pad))continue
      ctx.save();ctx.translate(x+ox,y+oy);ctx.rotate(angle)
      for(let j=0;j<5;j++){
        const a=j/5,b=(j+1)/5
        const y0=(a-.5)*width,y1=(b-.5)*width
        const tail0=(-.52+ends[j][0]+a*skew)*length,tail1=(-.52+ends[j+1][0]+b*skew)*length
        const tip0=(.53-ends[j][1]-(a-.4)**2*.45)*length,tip1=(.53-ends[j+1][1]-(b-.4)**2*.45)*length
        const ridge= j===0?20:j===3?-12:0
        ctx.fillStyle='rgb('+[value+ridge,heat+ridge*.35,load+ridge*1.35].map(Math.round).join(',')+')'
        ctx.beginPath();ctx.moveTo(tail0,y0);ctx.quadraticCurveTo(0,y0+bend,tip0,y0-width*.13)
        ctx.lineTo(tip1,y1-width*.14);ctx.quadraticCurveTo(0,y1+bend,tail1,y1+.25);ctx.closePath();ctx.fill()
      }
      ctx.restore()
    }
  }
  // Broad opaque washes, followed by groups of short strokes with a shared wrist direction.
  for(let pass=0;pass<3;pass++){
    const count=[110,310,510][pass]
    for(let i=0;i<count;i++){
      const x=r()*side,y=r()*side
      const theta=-.50+.39*Math.sin(2*Math.PI*(x+y)/side)+.30*Math.cos(y/side*4*Math.PI)
      const size=[75,36,21][pass]*(.48+r())
      const tone=(r()-.5)*[68,117,148][pass],warm=(r()-.5)*106
      const n=pass===0?1:2+Math.floor(r()*3)
      for(let j=0;j<n;j++){
        const shift=j*size*.21
        stamp((x-Math.sin(theta)*shift+side)%side,(y+Math.cos(theta)*shift+side)%side,
          size*(.72+r()*.53),size*(.20+r()*.20),theta+(r()-.5)*.63,
          128+tone+(r()-.5)*27,127+warm+(r()-.5)*47,128+tone*.70+(r()-.5)*58)
      }
    }
  }
  sheet=new T.CanvasTexture(canvas);sheet.name='Gouache · wash, pigment, bristle'
  sheet.wrapS=sheet.wrapT=T.RepeatWrapping;sheet.anisotropy=4
  sheet.colorSpace=T.NoColorSpace
  return sheet
}

const painted=new WeakSet<T.Material>()
export const moonWash={value:0}

/** Project onto local/rest geometry so the brushwork follows a turning sail or a swaying tree. */
export function paintMaterial(mat:LitMaterial,surface:Surface){
  if(painted.has(mat)||mat.userData.window)return
  painted.add(mat)
  const upstream=mat.onBeforeCompile,oldKey=mat.customProgramCacheKey()
  const [size,load,relief]=swatches[surface]
  const projection:Partial<Record<Surface,string>>={
    meadow:'strokePosition.xz',
    mountain:'vec2(dot(strokePosition.xz,vec2(.68,.32)),strokePosition.y*3.8+.16*sin(strokePosition.x*3.4)+.21*sin(strokePosition.z*3.3))',
    canopy:'vec2(dot(strokePosition.xz,vec2(.82,-.50)),strokePosition.y+.31*strokePosition.z)'
  }
  const coordinates=projection[surface]
  const dab=coordinates?'texture2D(strokeTile,'+coordinates+').rgb':'readStrokes(strokePosition,strokePlane)'
  mat.customProgramCacheKey=()=>oldKey+'-gouache-'+surface
  mat.onBeforeCompile=function(shader,renderer){
    upstream.call(this,shader,renderer)
    shader.uniforms.strokeTile={value:pigmentSheet()}
    shader.uniforms.strokeScale={value:1/size}
    shader.uniforms.strokeLoad={value:load}
    shader.uniforms.strokeRelief={value:relief}
    shader.uniforms.moonWash=moonWash
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`
      #include <common>
      uniform float strokeScale;
      varying vec3 strokePosition;
      varying vec3 strokePlane;
    `).replace('#include <project_vertex>',`
      // Rest coordinates are shared with the low-resolution reflection pass.
      vec3 paintPos=position;
      vec3 paintN=normal;
      #ifdef USE_INSTANCING
        paintPos=(instanceMatrix*vec4(position,1.)).xyz;
        paintN=mat3(instanceMatrix)*normal;
      #endif
      strokePosition=paintPos*strokeScale;
      strokePlane=normalize(paintN);
      #include <project_vertex>
    `)
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`
      #include <common>
      uniform sampler2D strokeTile;
      uniform float strokeLoad,strokeRelief,moonWash;
      varying vec3 strokePosition,strokePlane;
      vec3 readStrokes(vec3 p,vec3 n){
        vec3 w=abs(n)+.001;w*=w;w*=w;w/=dot(w,vec3(1.));
        return w.x*texture2D(strokeTile,p.zy+vec2(.19,.47)).rgb+
               w.y*texture2D(strokeTile,p.xz).rgb+
               w.z*texture2D(strokeTile,p.xy+vec2(.53,.21)).rgb;
      }
    `).replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 brush=${dab}-.5;
      float coverage=${surface==='meadow'?'mix(.34,1.,smoothstep(.13,.82,vSurfaceMix.x))*(1.-.44*clamp(vSurfaceMix.y,0.,1.))':'1.'};
      vec2 washUV=vec2(strokePosition.x+.43*strokePosition.z,strokePosition.y+.59*strokePosition.z);
      vec3 wash=texture2D(strokeTile,washUV*.28+vec2(.29,.73)).rgb-.5;
      float value=(brush.r*1.55+wash.r*.75)*coverage;
      float warmth=(brush.g+wash.g*.61)*strokeLoad*coverage;
      diffuseColor.rgb*=exp2(vec3(value*strokeLoad)+vec3(.80,.085,-.74)*warmth);
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 brushTangent=normalize(mat3(viewMatrix)*vec3(-.79,.18,.54));
      normal=normalize(normal+strokeRelief*coverage*(brush.b*2.1+.55*wash.b)*(brushTangent-normal*dot(normal,brushTangent)));
    `).replace('#include <opaque_fragment>',`
      vec3 sceneNormal=inverseTransformDirection(normal,viewMatrix);
      float sunDot=dot(sceneNormal,normalize(vec3(-.51,.72,.46)));
      float brokenEdge=(smoothstep(-.10,.30,sunDot+brush.b*.68)-smoothstep(-.10,.30,sunDot))*strokeLoad;
      outgoingLight*=exp2(vec3(.42,.33,.19)*brokenEdge);
      if(moonWash>.01){
        vec3 lunar=normalize(vec3(-.30,.48,-.85));
        float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.18);
        float litRim=smoothstep(-.24,.77,dot(sceneNormal,lunar));
        float bristles=.76+.79*brush.b+.35*wash.r;
        outgoingLight+=vec3(.049,.079,.111)*edge*litRim*bristles*moonWash;
        ${surface==='stone'?`outgoingLight+=moonWash*diffuseColor.rgb*vec3(.079,.103,.126)*(.73+.49*sceneNormal.y+.16*brush.r);`:''}
        ${surface==='mountain'?`
        vec2 bed=vec2(strokePosition.x*.42+strokePosition.z*.21,strokePosition.y*2.7+.13*sin(strokePosition.x*4.1));
        vec3 scumble=texture2D(strokeTile,bed).rgb;
        float shoulder=smoothstep(.24,.72,sceneNormal.y)*smoothstep(.48,.73,scumble.r);
        outgoingLight+=vec3(.025,.036,.056)*moonWash*shoulder;
        `:''}
      }
      #include <opaque_fragment>
    `)
  }
  mat.needsUpdate=true
}
export function paintObjects(group:T.Object3D,surface:Surface){
  group.traverse(o=>{
    if(o instanceof T.Mesh){
      for(const m of Array.isArray(o.material)?o.material:[o.material]){
        if(m instanceof T.MeshStandardMaterial||m instanceof T.MeshLambertMaterial)paintMaterial(m,surface)
      }
    }
  })
}
