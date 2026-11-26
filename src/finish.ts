import * as T from 'three'
import type {Lighting} from './presets'

// Contrast is pivoted on middle grey. Saturation rolls off on already vivid dyes and tiles.
const grade={day:[1.05,.09,1.036],dusk:[1.06,.06,1.058],night:[1.065,-.025,1]} as const

// A single low-radius pass preserves the painted motifs while rounding harsh pixel transitions.
export function paintedFrame(renderer:T.WebGLRenderer){
  const target=new T.WebGLRenderTarget(1,1,{type:T.UnsignedByteType,colorSpace:T.SRGBColorSpace})
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  const material=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{source:{value:target.texture},pixel:{value:new T.Vector2(1,1)},grade:{value:new T.Vector3()}},
    vertexShader:'varying vec2 vUv;void main(){vUv=.5+.5*position.xy;gl_Position=vec4(position,1.);}',
    fragmentShader:`
      varying vec2 vUv;uniform sampler2D source; uniform vec2 pixel;uniform vec3 grade;
      void main(){
        vec3 c=texture2D(source,vUv).rgb;
        const vec3 luma=vec3(.2126,.7152,.0722);
        float nw=dot(texture2D(source,vUv-.5*pixel).rgb,luma);
        float se=dot(texture2D(source,vUv+.5*pixel).rgb,luma);
        float ne=dot(texture2D(source,vUv+vec2(.5,-.5)*pixel).rgb,luma);
        float sw=dot(texture2D(source,vUv+vec2(-.5,.5)*pixel).rgb,luma);
        vec2 along=vec2(nw+ne-sw-se,ne+se-nw-sw);
        float edge=max(abs(along.x),abs(along.y));
        if(edge>.045){
          vec2 offset=.65*pixel*along/edge;
          vec3 smoothEdge=.5*(texture2D(source,vUv+offset).rgb+texture2D(source,vUv-offset).rgb);
          c=mix(c,smoothEdge,.66);
        }
        float lum=dot(c,vec3(.2126,.7152,.0722));
        float chroma=max(max(c.r,c.g),c.b)-min(min(c.r,c.g),c.b);
        c=mix(vec3(lum),c,grade.x-.060*smoothstep(.13,.53,chroma));
        c*=grade.z*exp2(grade.y*clamp(log2(max(lum,.003)/.23),-2.65,1.32));
        float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
        c+=grain*.0045*(.35+sqrt(max(lum,0.)));
        c*=1.-.036*dot(vUv-.5,vUv-.5);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`})
  const screen=new T.Scene(),camera=new T.Camera()
  const triangle=new T.Mesh(geometry,material);triangle.frustumCulled=false;screen.add(triangle)
  return {resize(w:number,h:number){target.setSize(w,h);material.uniforms.pixel.value.set(1/w,1/h)},
    render(scene:T.Scene,eye:T.Camera,time:Lighting){
      material.uniforms.grade.value.set(...grade[time])
      renderer.setRenderTarget(target)
      const before=renderer.info.render.calls
      renderer.render(scene,eye)
      const sceneCalls=renderer.info.render.calls-before
      renderer.setRenderTarget(null);renderer.render(screen,camera)
      return sceneCalls
    }}
}
