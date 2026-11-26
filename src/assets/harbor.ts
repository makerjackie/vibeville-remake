import * as THREE from 'three';
import { finishMaterial, type Finish } from './harbor-textures';

type P = [number, number, number];
const timber = ['#805435','#875e41','#745036','#976744','#90613e'];
const stone = ['#acac96','#c2baa0','#999f90','#c5bea7','#b5b5a3','#a4a596','#b9b299'];
const ochre='#ceab67', iron='#354147', dark='#584333', gold='#dba747';
const dyeColors=['#c87814','#ab3238','#354782'];
const v=(a:P)=>new THREE.Vector3(...a);
const primitives=new Map<string,THREE.BufferGeometry>();
function tinted(g:THREE.BufferGeometry, hex:string){
  const c=new THREE.Color(hex), cols=new Float32Array(g.getAttribute('position').count*3);
  for(let i=0;i<cols.length;i+=3){cols[i]=c.r;cols[i+1]=c.g;cols[i+2]=c.b}
  g.setAttribute('color',new THREE.BufferAttribute(cols,3));
  return g;
}
function cached(key:string, color:string, create:()=>THREE.BufferGeometry) {
  const id=key+color;
  let g=primitives.get(id);
  if(!g){g=tinted(create(),color);primitives.set(id,g)}
  return g;
}
function mesh(root:THREE.Group,g:THREE.BufferGeometry, m:THREE.Material, p:P=[0,0,0]) {
  const o=new THREE.Mesh(g,m);
  o.position.set(...p);o.castShadow=true;o.receiveShadow=true;root.add(o);return o;
}
function box(root:THREE.Group,p:P, size:P, color=timber[0],finish:Finish='timber') {
  const obj=mesh(root,cached('box',color,()=>new THREE.BoxGeometry(1,1,1)),finishMaterial(finish),p);
  obj.scale.set(...size);return obj;
}
function cyl(root:THREE.Group,p:P,top:number,base:number,h:number,color:string,segments=10,finish:Finish='plain') {
  const ratio=base===0?0:top/base;
  const g=cached('c'+segments+','+ratio.toFixed(5),color,()=>new THREE.CylinderGeometry(ratio,1,1,segments));
  const obj=mesh(root,g,finishMaterial(finish),p);
  obj.scale.set(base,h,base);
  return obj;
}
function beam(root:THREE.Group,a:P,b:P,w:number,color:string, round=false,finish:Finish='timber') {
  const start=v(a),end=v(b),dir=end.clone().sub(start),mid=start.addScaledVector(dir,.5).toArray() as P;
  const obj=round?cyl(root,mid,w*.5,w*.5,dir.length(),color,6,finish):box(root,mid,[w,dir.length(),w],color,finish);
  obj.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
  return obj;
}
function ring(root:THREE.Group,p:P,rad:number,tube:number,color:string,n=14){
  const g=cached('t'+n+','+(tube/rad).toFixed(4),color,()=>new THREE.TorusGeometry(1,tube/rad,5,n));
  const obj=mesh(root,g,finishMaterial(),p);
  obj.scale.setScalar(rad);obj.rotation.x=Math.PI/2;return obj;
}
function patch(root:THREE.Group, cols:number,rows:number,point:(u:number,v:number)=>P, 
    finish:Finish, color='#ffffff', ink?:string, repeat:P=[1,1,0]){
  const pos:number[]=[],uv:number[]=[],idx:number[]=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const a=i/cols,b=j/rows;
    pos.push(...point(a,b));uv.push(a*repeat[0],(1-b)*repeat[1]);
    if(i<cols&&j<rows){
      const k=j*(cols+1)+i;
      idx.push(k,k+cols+1,k+1,k+1,k+cols+1,k+cols+2);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);geo.computeVertexNormals();tinted(geo,color);
  return mesh(root,geo,finishMaterial(finish,ink));
}
function lampHead(g:THREE.Group,x:number,y:number,z:number,scale=1) {
  const head=new THREE.Group();
  head.position.set(x,y,z);head.scale.setScalar(scale);g.add(head);
  cyl(head,[0,0,0],.172,.13,.33,'#ffdd82',6);
  cyl(head,[0,-.185,0],.154,.108,.06,iron,6);
  cyl(head,[0,.22,0],.04,.236,.14,iron,6);
  cyl(head,[0,.315,0],.032,.042,.07,'#ab874b',6);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3,si=Math.sin(a),co=Math.cos(a);
    beam(head,[si*.132,-.17,co*.132],[si*.176,.169,co*.176],.023,iron,true,'plain');
  }
  const glow=new THREE.Object3D();glow.userData.lamp=true;head.add(glow);
}
export function lantern() {
  const g=new THREE.Group();
  cyl(g,[0,.12,0],.177,.21,.24,'#a8a18b',8,'stone');
  box(g,[0,1.43,0],[.135,2.72,.135],timber[1]);
  box(g,[.29,2.66,0],[.86,.115,.13],iron,'plain');
  box(g,[0,2.77,0],[.142,.065,.142],ochre);
  beam(g,[.01,2.22,0],[.46,2.64,0],.078,timber[0]);
  beam(g,[.62,2.63,0],[.62,2.43,0],.026,iron,true,'plain');
  lampHead(g,.62,2.13,0,.94);
  return g;
}
function stavedTub(g:THREE.Group, r:number, h:number, open:boolean) {
  const count=open?18:12;
  // Each strip has its own warm board tone; inner hoops and the upper lip follow the polygon.
  const prof = open?[[.02,.77],[.45,.94],[.98,1]]:[[.01,.8],[.13,.88],[.48,1],[.84,.91],[.98,.81]];
  for(let i=0;i<count;i++){
    const a0=(i+.036)/count*Math.PI*2,a1=(i+.964)/count*Math.PI*2;
    const pts=(a:number,at:number):P=>[Math.sin(a)*prof[at][1]*r,prof[at][0]*h,Math.cos(a)*prof[at][1]*r];
    for(let j=0;j<prof.length-1;j++)
      patch(g,1,1,(u,v)=>pts(a0+(a1-a0)*u,j+v),'timber',timber[(i*3)%timber.length]);
  }
  const coreHeight=h*(open?.92:.965);
  cyl(g,[0,coreHeight*.5,0],r*(open?.98:.8),r*(open?.74:.77),coreHeight,dark,count,'timber');
  for(const [level,rad]of(open?[[.15,.844],[.80,.986]]:[[.17,.915],[.77,.945]]))
    cyl(g,[0,h*level,0],r*rad*1.012,r*rad,h*.066,iron,count);
  ring(g,[0,h*.993,0],r*(open?.98:.803),r*.034,open?'#d5b06d':ochre,count);
  if(!open){
    cyl(g,[0,h*.981,0],r*.795,r*.795,h*.032,'#936832',count,'timber');
    for(const u of [-.38,0,.38]){
      box(g,[u*r,h,0],[.009,.008,2*r*Math.sqrt(.78*.78-u*u)],'#76502f');
    }
    cyl(g,[r*.27,h*1.012,r*.15],r*.07,r*.077,h*.024,'#604630',8);
  }
}
export function barrel() {const g=new THREE.Group();stavedTub(g,.275,.71,false);return g}
function crate() {
  const g=new THREE.Group();
  box(g,[0,.285,0],[.62,.53,.53],timber[0]);
  for(const z of [-.28,.28]){
    for(let i=0;i<3;i++)box(g,[0,.115+.175*i,z],[.65,.16,.04],timber[(i+1)%5]);
    for(const x of [-.3,.3])box(g,[x,.29,z*1.09],[.06,.56,.045],timber[3]);
    beam(g,[-.28,.08,z*1.12],[.28,.51,z*1.12],.055,ochre);
  }
  return g;
}
export function fruitBasket() {
  const g=new THREE.Group();
  cyl(g,[0,.19,0],.29,.21,.38,'#af854f',12,'timber');
  for(let j=0;j<6;j++)ring(g,[0,.045+j*.065,0],.219+j*.013,.012,j%2?ochre:'#c39455');
  for(let i=0;i<10;i++){
    const a=i*2.4,r=i<7?.165:.065, y=i<7?.38:.465;
    const c=['#e99530','#efad40','#d97c24'][i%3];
    const m=mesh(g,cached('fruit',c,()=>new THREE.IcosahedronGeometry(1,1)),finishMaterial(),
        [Math.cos(a)*r,y,Math.sin(a)*r]);m.scale.setScalar(.091);
    cyl(g,[Math.cos(a)*r,y+.083,Math.sin(a)*r],.008,.011,.024,'#64733a',5);
  }
  return g;
}
export function urn(){
  const g=new THREE.Group();
  const prof=[[0,.135],[.05,.17],[.29,.28],[.45,.3],[.55,.235],[.58,.145],[.65,.14],[.68,.158]];
  const bands=['#a14b32','#b85636','#b95936','#bf6441','#a7462d','#a8452d','#bd6141'];
  for(let i=1;i<prof.length;i++){
    const [lo,r0]=prof[i-1],[hi,r1]=prof[i];
    cyl(g,[0,(lo+hi)/2,0],r1,r0,hi-lo,bands[i-1],14);
  }
  ring(g,[0,.675,0],.148,.017,'#c16b45');
  cyl(g,[0,.674,0],.121,.121,.009,'#62392e',12);
  ring(g,[0,.32,0],.282,.012,'#dfb284');
  for(const s of [-1,1]){
    const h=ring(g,[s*.238,.51,0],.085,.018,'#ba5b3b');h.rotation.x=0;h.scale.y*=1.45;
  }
  return g;
}
export function dock(){
  const g=new THREE.Group();
  for(const x of [-.95,.95])box(g,[x,.34,2.9],[.185,.185,5.93],dark);
  for(let i=0;i<31;i++){
    const z=(i+.5)*5.8/31;
    box(g,[0,.455,z],[2.62+Math.sin(i*1.7)*.042,.12,5.8/31-.009],['#b4a389','#beb19b','#b1a088','#c1b096','#b5a58c'][i%5]);
    if(i%3===0)for(const x of [-.96,.96])cyl(g,[x,.517,z+.02],.015,.016,.007,'#706756',6);
  }
  for(const z of [.15,2.45,4.12,5.62]){
    for(const x of [-1.23,1.23]){
      const tall=z<2.5;
      const postTop=tall?2.8:.85;
      cyl(g,[x,(postTop-.69)/2,z],.089,.115,postTop+.69,timber[(Math.round(z*3))%5],8,'timber');
      cyl(g,[x,.685,z],.112,.115,.085,iron,8);
      cyl(g,[x,postTop-.048,z],.095,.099,.075,ochre,8);
      ring(g,[x,.805,z],.09,.018,'#caaa72',8);
    }
  }
  for(const z of [.13,2.51])box(g,[0,2.765,z],[2.81,.116,.13],iron,'plain');
  patch(g,12,8,(u,v)=>[(u-.5)*2.86,2.82-.16*Math.sin(v*Math.PI)+.045*Math.cos(u*Math.PI),-.04+2.72*v],'stripe');
  for(const z of [-.04,2.68])patch(g,16,1,(u,v)=>[(u-.5)*2.86,2.82+.045*Math.cos(u*Math.PI)-v*(.13+.028*Math.sin(u*16*Math.PI)**2),z],'stripe');
  const b=barrel();b.position.set(-.86,.517,.97);g.add(b);
  const c=crate();c.position.set(.61,.517,.61);c.rotation.y=.15;g.add(c);
  const l=lantern();l.position.set(-1.08,.51,3.55);l.scale.setScalar(.82);g.add(l);
  return g;
}
export function boat(){
  const g=new THREE.Group();
  const xs=[-1.88,-1.52,-1.09,-.52,.15,.78,1.30,1.65,1.94];
  const ws=[.045,.37,.55,.655,.675,.58,.42,.237,.026];
  const sheer=[.50,.39,.34,.31,.31,.34,.4,.51,.67];
  const hullBands=['#314f4e','#466c67','#547f78','#508783','#69958b'];
  for(const s of [-1,1]){
    for(let i=0;i<xs.length-1;i++){
      const p=(i:number,t:number,inside=false):P=>[
        xs[i],-.18 + (sheer[i]+.18)*t+(inside?.05:0),
        s*Math.max(.009,ws[i]*(.23+.77*Math.pow(t,.63))-(inside?.046:0)),
      ];
      for(let k=0;k<5;k++){
        patch(g,1,1,(u,v)=>p(i+u,(k+v)/5),'timber',hullBands[k]);
      }
      patch(g,1,1,(u,v)=>p(i+u,v*.90+.03,true),'timber','#5a928b');
      beam(g,p(i,1),p(i+1,1),.071,'#d8b07b');
      beam(g,p(i,.08),p(i+1,.08),.036,'#826642');
    }
  }
  patch(g,8,1,(u,v)=>[xs[Math.round(u*8)],-.127,(v-.5)*ws[Math.round(u*8)]*.44],'timber','#5c8071');
  for(const [x,w,y]of [[-1.14,.98,.21],[-.19,1.29,.224],[.86,1.04,.26]])
    box(g,[x,y,0],[.176,.061,w],'#976c41');
  beam(g,[-.32,-.1,0],[-.32,3.13,0],.062,'#75513b',true);
  beam(g,[-.36,.64,0],[1.41,.77,0],.052,'#98663b',true);
  patch(g,13,10,(u,v)=>[
    -.314+v*u*1.68,3.03-v*(2.37-.13*u),.018+.17*Math.sin(Math.PI*u)*v*Math.sin(Math.PI*v*.8),
  ],'sail');
  for(const tip of [[-1.81,.47,0],[1.85,.61,0]] as P[]){
    beam(g,[-.32,3.10,0],tip,.013,'#bb9d72',true);
  }
  return g;
}
export function cart() {
  const g=new THREE.Group();
  box(g,[0,.56,0],[1.04,.105,1.39],'#835135');
  for(const x of [-.5,.5]){
    for(let i=0;i<3;i++)box(g,[x,.65+i*.125,0],[.07,.115,1.46],timber[(i+2)%5]);
    for(const z of [-.62,.62])box(g,[x*1.09,.795,z],[.041,.49,.074],timber[2]);
    beam(g,[x*.76,.54,.47],[x*.88,.52,2.03],.074,timber[0]);
  }
  for(let i=0;i<3;i++)box(g,[0,.65+i*.125,-.68],[1.02,.115,.08],timber[i]);
  beam(g,[-.73,.43,0],[.73,.43,0],.1,'#705237',true);
  for(const s of [-1,1]){
    const wheel=new THREE.Group();g.add(wheel);wheel.position.set(s*.614,.43,0);wheel.rotation.z=Math.PI/2;
    ring(wheel,[0,0,0],.388,.047,'#b7874a',14);
    ring(wheel,[0,0,0],.428,.018,iron,14);
    for(let i=0;i<9;i++){
      const a=i/9*Math.PI*2;
      beam(wheel,[0,0,0],[.38*Math.cos(a),0,.38*Math.sin(a)],.041,ochre);
    }
    cyl(wheel,[0,0,0],.077,.079,.176,'#b58952',9);
  }
  const b=barrel();b.position.set(.07,.61,-.30);b.scale.setScalar(.79);g.add(b);
  return g;
}
export function dyePavilion(){
  const g=new THREE.Group();
  for(const x of [-2,2])for(const z of [-1.34,1.34]){
    box(g,[x,1.22,z],[.168,2.44,.168],timber[1]);
    box(g,[x,.10,z],[.18,.115,.18],iron,'plain');
    beam(g,[x,1.88,z],[x-Math.sign(x)*.52,2.39,z],.093,timber[2]);
    beam(g,[x,1.97,z],[x,2.38,z-Math.sign(z)*.47],.09,timber[2]);
  }
  const w=2.31,d=1.64,ridge=.66;
  for(const s of [-1,1]){
    box(g,[0,2.42,s*d],[w*2,.15,.11],iron,'plain');
    box(g,[0,2.484,s*d],[w*2+.03,.055,.13],ochre);
    box(g,[s*w,2.415,0],[.12,.15,d*2],iron,'plain');
    patch(g,12,5,(u,v)=>[(u-.5)*2*(w*(1-v)+ridge*v),2.52+1.28*v,s*d*(1-v)],'shingle','#bc8e58',undefined,[2,1,0]);
    patch(g,8,5,(u,v)=>[s*(w*(1-v)+ridge*v),2.52+1.28*v,(u-.5)*2*d*(1-v)],'shingle','#bc8e58');
    for(const t of [-1,1])
      beam(g,[s*w,2.53,t*d],[s*ridge,3.81,0],.045,'#cda066');
  }
  beam(g,[-ridge,3.81,0],[ridge,3.81,0],.067,ochre);
  for(const [x,z,color] of [[-1.04,.64,'#edaf20'],[.85,.65,'#b32f54'],[.02,-.73,'#424e8c']] as const){
    const tub=new THREE.Group();tub.position.set(x,0,z);g.add(tub);
    stavedTub(tub,.681,.79,true);
    patch(tub,20,3,(u,v)=>{
      const a=u*Math.PI*2,r=v*.649;
      return [r*Math.cos(a),.756-.005*Math.cos(v*8),r*Math.sin(a)];
    },'dye',color);
    for(let i=0;i<3;i++){
      const ripple=ring(tub,[.03,.76+i*.001,.005],.16+i*.137,.007,
        '#'+new THREE.Color(color).multiplyScalar(1.08+i*.04).getHexString(),24);
      ripple.scale.z*=.76;
    }
    beam(tub,[-.29,.76,.23],[.45,1.58,-.28],.045,ochre,true);
  }
  lampHead(g,-.11,2.08,.17);
  return g;
}
export function spiralTower(){
  const g=new THREE.Group();
  for(let i=0;i<4;i++){
    const r=1.22-i*.081;
    cyl(g,[0,.115+i*.20,0],r-.06,r+.02,.23,stone[(i+1)%stone.length],16,'stone');
    for(let j=0;j<14;j++){
      const a=(j+i*.47)/14*Math.PI*2;
      const obj=box(g,[Math.sin(a)*(r-.015),.115+i*.20,Math.cos(a)*(r-.015)],[.35,.164,.105],stone[(i+j*5)%stone.length],'stone');
      obj.rotation.y=a;
    }
  }
  for(let i=0;i<6;i++){
    const a=i/6*Math.PI*2;
    beam(g,[Math.sin(a)*.82,.68,Math.cos(a)*.82],[Math.sin(a)*1.04,5.91,Math.cos(a)*1.04],.09,timber[0]);
    beam(g,[0,6.29,0],[1.23*Math.sin(a),5.89,1.23*Math.cos(a)],.06,iron);
    for(let j=0;j<3;j++){
      const b=a+Math.PI/3;
      beam(g,[Math.sin(a)*.91,1.0+j*1.45,Math.cos(a)*.91],[Math.sin(b)*.97,2.45+j*1.45,Math.cos(b)*.97],.053,timber[2]);
    }
  }
  for(const y of [1.03,2.64,4.25,5.91])
    ring(g,[0,y,0],1.2,.043,iron,12);
  for(let k=0;k<3;k++){
    // Three lengths of cloth spiral in parallel, with air between the selvedges.
    patch(g,58,4,(u,b)=>{
      const a=2*Math.PI*(u*1.02+k/3),r=1.31+.12*Math.sin(b*Math.PI)+.045*Math.sin(u*32+k);
      return [r*Math.cos(a),1.02+u*3.96+b*.89,r*Math.sin(a)];
    },'brocade','#ffffff',dyeColors[k],[5,1,0]);
  }
  // The textile lengths fold back over the crown and fasten at the top mast.
  for(let k=0;k<3;k++){
    const a=(k/3+.02)*Math.PI*2;
    patch(g,5,3,(u,b)=>{
      const angle=a+(b-.5)*.64;
      const radius=1.31*(1-u)+.18*u;
      return [Math.cos(angle)*radius,5.88+.32*u-.08*Math.sin(Math.PI*u),Math.sin(angle)*radius];
    },'brocade','#ffffff',dyeColors[k]);
  }
  cyl(g,[0,6.16,0],.024,.07,.31,'#ae813d',7);
  cyl(g,[0,6.38,0],0,.095,.18,gold,7);
  return g;
}
export function dryingRack(color:string){
  const g=new THREE.Group();
  for(const x of [-.68,.68]){
    for(const z of [-1.86,1.86]){
      const upper=z<0?1.5:.53;
      beam(g,[x,.02,z],[x,upper+.07,z],.071,timber[2],true);
    }
    beam(g,[x,.53,1.86],[x,1.52,-1.86],.052,ochre,true);
  }
  for(const z of [-1.85,0,1.85]){
    const y=1.03-z*.267;
    beam(g,[-.76,y,z],[.76,y,z],.058,timber[0],true);
  }
  patch(g,6,16,(u,v)=>[(u-.5)*1.28,1.507-v*.976-.09*Math.sin(v*2*Math.PI)**2-.018*Math.sin(u*6*Math.PI),v*3.67-1.835],'brocade','#ffffff',color);
  return g;
}
export function bannerLine(length:number){
  const g=new THREE.Group();
  const height=3.28;
  for(const x of [-length/2,length/2]){
    box(g,[x,height*.5,0],[.139,height,.139],timber[1]);
    box(g,[x,height-.12,0],[.16,.069,.16],iron,'plain');
    cyl(g,[x,height+.019,0],.095,.085,.072,ochre,6);
  }
  const curve=(u:number)=>height-.157-.28*Math.sin(u*Math.PI);
  for(let i=0;i<12;i++)
    beam(g,[length*(i/12-.5),curve(i/12),0],[length*((i+1)/12-.5),curve((i+1)/12),0],.026,'#bfa271',true);
  const n=Math.max(2,Math.round(length/.92));
  for(let i=0;i<n;i++){
    const flag=new THREE.Group();g.add(flag);
    const center=(i+.5)/n, drop=1.33+Math.sin(i*1.96)*.092;
    flag.position.set(length*(center-.5),curve(center),0);
    flag.userData.motion='cloth';
    const w=length/n*.91;
    patch(flag,8,5,(u,v)=>[(u-.5)*w,curve(center+(u-.5)*.91/n)-curve(center)-v*(drop+.034*Math.cos(u*10)),
      .056*Math.sin(3*Math.PI*u+i*.57)*(.27+v)+.037*Math.sin(Math.PI*v)],'brocade','#ffffff',dyeColors[i%3]);
  }
  return g;
}
function archBrick(g:THREE.Group,x0:number,x1:number,lower0:number,lower1:number,upper0:number,upper1:number,depth:number, z:number, tint:string){
  const shape=new THREE.Shape();
  shape.moveTo(x0,lower0);shape.lineTo(x1,lower1);shape.lineTo(x1,upper1);shape.lineTo(x0,upper0);shape.closePath();
  const geo=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:1});
  mesh(g,tinted(geo,tint),finishMaterial('stone'),[0,0,z-depth*.5]);
}
export function stoneBridge(length=7){
  const g=new THREE.Group(),half=length*.5;
  const archHalf=half*.79,archTop=1.15;
  const under=(x:number)=>-.4+(archTop+.4)*Math.sqrt(Math.max(0,1-(x/archHalf)**2));
  const path=(x:number)=>1.50-.45*(x/half)**2;
  const count=28;
  for(let i=0;i<count;i++){
    const x0=(i/count-.5)*length,x1=((i+1)/count-.5)*length;
    archBrick(g,x0,x1,under(x0),under(x1),path(x0),path(x1),1.93,0,'#879088');
  }
  // Individual voussoirs expose their radial joints inside the curved opening.
  for(const z of [-.985,.985]){
    const n=19;
    for(let i=0;i<n;i++){
      const a0=i/n*Math.PI+.006,a1=(i+1)/n*Math.PI-.006;
      const shape=new THREE.Shape();
      const point=(a:number,r:number)=>[Math.cos(a)*(archHalf+r),-.4+Math.sin(a)*(archTop+.4+r)] as const;
      shape.moveTo(...point(a0,.012));shape.lineTo(...point(a1,.012));shape.lineTo(...point(a1,.227));shape.lineTo(...point(a0,.227));shape.closePath();
      const geo=new THREE.ExtrudeGeometry(shape,{depth:.085,bevelEnabled:false});
      mesh(g,tinted(geo,stone[(i*3)%stone.length]),finishMaterial('stone'),[0,0,z-.042]);
    }
    for(let row=0;row<7;row++){
      const cols=Math.ceil(length/.39),dx=length/cols;
      for(let i=-1;i<cols;i++){
        const x0=Math.max(-half,(i+(row%2)*.5)*dx-half)+.008;
        const x1=Math.min(half,(i+1+(row%2)*.5)*dx-half)-.008;
        if(x1<=x0)continue;
        const hi=(x:number)=>path(x)-.025-row*.213,lo=(x:number)=>Math.max(under(x)+.26,hi(x)-.195);
        if(Math.min(hi(x0)-lo(x0),hi(x1)-lo(x1))<.06)continue;
        archBrick(g,x0,x1,lo(x0),lo(x1),hi(x0),hi(x1),.06,z,stone[(i+row*5+8)%stone.length]);
      }
    }
    for(let row=0;row<2;row++){
      const cols=Math.ceil(length/.56),dx=length/cols;
      for(let i=-1;i<cols;i++){
        const x0=Math.max(-half,(i+(row%2)*.5)*dx-half)+.007,x1=Math.min(half,(i+1+(row%2)*.5)*dx-half)-.007;
        if(x1<=x0)continue;
        archBrick(g,x0,x1,path(x0)+row*.17,path(x1)+row*.17,path(x0)+row*.17+.167,path(x1)+row*.17+.167,
          row===0?.21:.249,z*.94,stone[(i+row+8)%stone.length]);
      }
    }
  }
  for(let j=0;j<5;j++){
    const z=(j-2)*.322;
    const cols=Math.ceil(length/.49);
    for(let i=-1;i<cols;i++){
      const dx=length/cols,x0=Math.max(-half,(i+(j%2)*.5)*dx-half)+.008,x1=Math.min(half,(i+1+(j%2)*.5)*dx-half)-.008;
      if(x1<=x0)continue;
      archBrick(g,x0,x1,path(x0)-.01,path(x1)-.01,path(x0)+.025,path(x1)+.025,.312,z,stone[(i+3*j+8)%stone.length]);
    }
  }
  return g;
}
