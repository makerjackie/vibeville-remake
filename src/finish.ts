import * as T from 'three'

// A single low-radius pass preserves the painted motifs while rounding harsh pixel transitions.
export function paintedFrame(renderer:T.WebGLRenderer){
  const target=new T.WebGLRenderTarget(1,1,{type:T.UnsignedByteType,colorSpace:T.SRGBColorSpace})
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  const material=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{source:{value:target.texture},pixel:{value:new T.Vector2(1,1)},evening:{value:0}},
    vertexShader:'varying vec2 vUv;void main(){vUv=.5+.5*position.xy;gl_Position=vec4(position,1.);}',
    fragmentShader:`
      varying vec2 vUv;uniform sampler2D source; uniform vec2 pixel;uniform float evening;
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
        c=mix(vec3(lum),c,1.085-.025*evening);
        c*=vec3(1.015,1.012,.996);
        float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
        c+=grain*.0045*(.35+sqrt(max(lum,0.)));
        c*=1.-.036*dot(vUv-.5,vUv-.5);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`})
  const screen=new T.Scene(),camera=new T.Camera()
  const triangle=new T.Mesh(geometry,material);triangle.frustumCulled=false;screen.add(triangle)
  return {resize(w:number,h:number){target.setSize(w,h);material.uniforms.pixel.value.set(1/w,1/h)},
    render(scene:T.Scene,eye:T.Camera,night:boolean){
      material.uniforms.evening.value=night?1:0
      renderer.setRenderTarget(target)
      const before=renderer.info.render.calls
      renderer.render(scene,eye)
      const sceneCalls=renderer.info.render.calls-before
      renderer.setRenderTarget(null);renderer.render(screen,camera)
      return sceneCalls
    }}
}
