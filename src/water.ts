import * as T from 'three'
import type {Lighting,Village} from './presets'
import { elevationTexture } from './landscape'

// The elevation mask is sampled in world space, so the foam follows both bends of the inlet.
export function water(id:Village){
  const uniforms={
    elevation:{value:elevationTexture(id)},seconds:{value:0},deep:{value:new T.Color()},shallow:{value:new T.Color()},
    foam:{value:new T.Color()},haze:{value:new T.Color()},ink:{value:0}
  }
  const material=new T.ShaderMaterial({uniforms,vertexShader:`
    varying vec3 wp;
    void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
  fragmentShader:`
    varying vec3 wp;
    uniform sampler2D elevation;uniform float seconds,ink;uniform vec3 deep,shallow,foam,haze;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
    void main(){
      vec2 p=wp.xz;
      float hh=texture2D(elevation,p/88.+.5).r*10.-3.;
      if(max(abs(p.x),abs(p.y))>43.7)hh=-3.;
      vec2 q=p*vec2(1.1,5.5);q.x+=seconds*.27;q.y+=.36*sin(p.x*1.7+seconds*.55)+.29*sin(p.x*3.1+p.y);
      float broad=noise2(p*vec2(.27,.66)+vec2(seconds*.04,0.));
      float brush=noise2(q)*.64+noise2(q*vec2(.93,1.9))*.36;
      vec3 c=mix(deep,shallow,.37*broad+.42*smoothstep(-2.3,-.02,hh));
      c*=.94+.09*broad;
      float lines=smoothstep(.73,.85,brush)*(.25+.15*broad);
      c=mix(c,foam,lines);
      float foamline=1.-smoothstep(.024,.092,abs(hh+.052+.023*sin(p.x*3.3+seconds*1.22)+.017*sin(p.y*3.1-seconds)));
      c=mix(c,foam,foamline*.83);
      float distanceFade=smoothstep(36.,133.,distance(wp,cameraPosition));
      c=mix(c,haze,distanceFade*.72);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`})
  const plane=new T.Mesh(new T.PlaneGeometry(450,450),material)
  plane.rotation.x=-Math.PI*.5
  return {mesh:plane,setTime(t:Lighting){
    uniforms.deep.value.set(t==='night'?'#23475d':t==='day'?'#53a7b2':'#648e94')
    uniforms.shallow.value.set(t==='night'?'#496774':t==='day'?'#8ed7cc':'#9eb5a5')
    uniforms.foam.value.set(t==='night'?'#8698a3':t==='day'?'#e3f4d8':'#edd8b1')
    uniforms.haze.value.set(t==='night'?'#607087':t==='day'?'#b5d5ce':'#ccafa2')
  },update(t:number){uniforms.seconds.value=t}}
}
