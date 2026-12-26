import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const s=new T.Scene(),c=new T.PerspectiveCamera(49,1,.15,1800),r=new T.WebGLRenderer({antialias:true});
document.body.append(r.domElement);
r.setPixelRatio(Math.min(devicePixelRatio,1.6));
const ctrl=new OrbitControls(c,r.domElement);c.position.set(2,5,124);ctrl.target.set(0,24,0);ctrl.maxDistance=340;
s.fog=new T.FogExp2(0xe89d89,.0036);
s.add(new T.HemisphereLight(0xffe8ff,0xb38dbb,1.64));
let sun=new T.DirectionalLight(0xffc595,3.1);sun.position.set(-160,75,-70);s.add(sun);
let fill=new T.DirectionalLight(0xbad5ff,1);fill.position.set(6,4,5);s.add(fill);
const nearSite=(x,z,w)=>[[-83,25],[78,42],[0,-94]].some(([a,b])=>Math.hypot(x-a,z-b)<w+21);let seed=869,rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296),pi=Math.PI,S=Math.sin,C=Math.cos;
const noise=`
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fb(vec2 p){float a=.54,v=0.;for(int i=0;i<7;i++){v+=a*n(p);p=mat2(1.6,1.24,-1.24,1.6)*p;a*=.5;}return v;}
`;
function shader(g,body){let m=new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,vertexShader:'varying vec3 w; void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',fragmentShader:'varying vec3 w;'+noise+'void main(){'+body+'}'}));s.add(m);return m}
let sky=shader(new T.SphereGeometry(1100,48,32),`
vec3 d=normalize(w-cameraPosition);float h=max(.0,d.y),l=length(d-normalize(vec3(-.65,.20,-1.)));
vec2 p=d.xz/(h+.14)*1.33;float f=fb(p+fb(p*1.3)*1.27);
vec3 col=mix(vec3(1.,.64,.47),vec3(.145,.10,.34),smoothstep(.01,.74,h));
col=mix(col,mix(vec3(1.,.45,.29),vec3(.31,.14,.38),smoothstep(.43,.71,f)),smoothstep(.33,.56,f)*smoothstep(.01,.2,h));
col=mix(col,vec3(1.,.8,.62),.86*exp(-l*2.6))+vec3(.8,.66,.46)*exp(-l*8.)+.45*(1.-smoothstep(.033,.037,l));
gl_FragColor=vec4(col,1.);`);
shader(new T.PlaneGeometry(1500,1500).rotateX(-pi/2).translate(0,-21,0),`
vec2 q=w.xz*.15;float f=fb(q+fb(q*2.));float a=abs(f-.5);vec3 col=mix(vec3(1.,.78,.27),vec3(1.,.23,.028),smoothstep(0.,.024,a));col=mix(col,vec3(.19,.06,.11)*(.7+n(q*12.)),smoothstep(.024,.083,a));gl_FragColor=vec4(mix(col,vec3(.94,.48,.38),smoothstep(50.,380.,length(w-cameraPosition))),1.);`);
const batches=new Map(),o=new T.Object3D(),cube=new T.BoxGeometry(),rock=new T.DodecahedronGeometry(1,1),gem=new T.OctahedronGeometry(1),geo={};
function put(g,k,x,y,z,a,b,d,ry=0,rz=0,rx=0){
let key=g.uuid+k;if(!batches.has(key))batches.set(key,[g,k,[]]);o.position.set(x,y,z);o.scale.set(a,b,d);o.rotation.set(rx,ry,rz,'YXZ');o.updateMatrix();batches.get(key)[2].push(o.matrix.clone())}
const box=(...p)=>put(cube,...p),ring=(k,x,y,z,R,H,t=1,N=64)=>put(geo[t+'_'+N]??=new T.CylinderGeometry(t,1,1,N),k,x,y,z,R,H,R);
const steel=0x343451,ink=0x13162b,gold=0xc58041,lit='#ffcd77',blue='#94efff',violet='#ae8aff',silver=0x9796ad;
function radial(count,x,z,R,cb,off=0){for(let i=0;i<count;i++){let a=2*pi*i/count+off;cb(x+R*S(a),z+R*C(a),a,i)}}
function band(x,z,y,R,h,n=48){
ring(ink,x,y,z,R,h);
for(let sign of [-1,1]){ring(steel,x,y+sign*h*.46,z,R+.23,.32);ring(gold,x,y+sign*h*.36,z,R+.12,.08)}
radial(n,x,z,R,(X,Z,a,i)=>{box(i%4?silver:gold,X,y,Z,.14,h,.35,a);for(let j=0;j<3;j++)box(rnd()>.3?i%5?violet:lit:steel,X+.97*pi*R/n*C(a),y+(j-1)*h*.18,Z-.97*pi*R/n*S(a),1.36*pi*R/n,.085,.12,a)})}
function stack(x,z,y,R,H){ring(steel,x,y+H/2,z,R,H, .85,12);
for(let t of [.05,.15,.76,.92])ring(t==.76?gold:ink,x,y+H*t,z,R*(1.08-.15*t),.65,1,12);
radial(12,x,z,R*.97,(X,Z,a,i)=>box(i%3?silver:gold,X,y+H*.45,Z,R*.24,H*.58,.19,a));band(x,z,y+H*.83,R,1.35,16);
ring(silver,x,y+H,z,R*.92,H*.19,.23,12);ring(gold,x,y+H*1.15,z,.14,H*.23,.2);ring(lit,x,y+H*1.27,z,.09,.22)}
for(let [y,R,h,k,t] of [[-14,15,17,ink,1.6],[-7,26,4,steel,1.17],[-4,31,2,gold,1],[0,30,7,steel,1],[4,32,1,silver,1],[7,22,5,ink,1],[10,26,1,steel,1],[12,24,3,steel,.78],[25,10,27,ink,1],[39,11,2,steel,.75],[47,6,16,steel,1],[56,7,2,gold,.6],[60,4,8,ink,1],[64,5,4,steel,.22]])ring(k,0,y,0,R,h,t);
for(let [y,R,h] of [[-3,31,2],[2,31.5,3],[8,25,3],[14,13,3],[19,10,3],[26,10,6],[34,10,5],[38,11,2],[42,7.7,2],[46,7,2],[50,6.7,2],[54,7.5,3],[62,5,1.6]])band(0,0,y,R,h,Math.round(R*6));
radial(12,0,0,10.22,(x,z,a,i)=>{box(steel,x,25,z,1.15,23,.8,a);box(gold,x*1.04,25,z,.46,22,.18,a);box(lit,x*1.052,26,z,.09,16,.1,a);box(blue,x*.4,59,z,.28,4,.28,a)});
radial(10,0,0,19,(x,z,a,i)=>stack(x,z,12,1.9,i%2?11:16),pi/10);
radial(16,0,0,28,(x,z,a,i)=>{ring(steel,x,6,z,2.6,3,.8,10);band(x,z,7,2.1,1.5,12);if(i%2)stack(x,z,7.6,1.25,5)},pi/16);
radial(10,0,0,20,(x,z,a,i)=>{let y=47+S(3*a)*3;ring(steel,x,y,z,3,2,.54,12);ring(gold,x,y-.5,z,3.1,.25);ring(violet,x,y-.8,z,3,.15);ring(ink,x,y-1.6,z,.3,1.6,2,8);ring(blue,x,y+1,z,1,.2);put(gem,0x8055eb,x,y+10,z,1.05,8.5,1.05,a);put(gem,violet,x+.35,y+10,z+.35,.4,8,.4,a)},.19);
for(let z=34;z<290;z+=6){
box(steel,0,-.73,z,15,1.4,5.97);box(ink,0,.001,z-2.99,14,.02,.055);box(silver,0,0,z,.15,.035,3);
for(let d of [-1,1]){
box(silver,d*5.22,.013,z,.51,.03,2.3,d*.28);box(gold,d*5.9,0,z,.22,.05,6);box(ink,d*7,.32,z,.7,.94,6);box(silver,d*7,.87,z,.85,.2,6);
box(blue,d*6.64,.54,z,.05,.1,5.6);box(steel,d*7.1,-1.2,z,1,1.5,5.9);
if(z%12==10){box(ink,d*7,1.4,z,1.2,1.5,1.2);box(lit,d*7,2.2,z,1.1,.22,1.1);box(gold,d*7,2.4,z,1.2,.14,1.2);ring(steel,d*5,-11,z,1.4,21,1,8)}
}}
box(ink,0,4,31,11,9,2);
for(let d of [-1,1]){stack(d*6,31,0,1.85,13);box(gold,4*d,3,32.1,.4,6,.4);box(blue,3.65*d,3,32.1,.11,6,.4);box(gold,d*2,7,32.15,4.7,.45,.45,0,-d*.45)}
for(let i=-3;i<=3;i++)box(steel,i,3,32.1,.93,5.9,.1);
put(gem,lit,0,9,32.8,1.34,1.7,.6);
const palette=[0x563c41,0x61434a,0x89584d,0x452f3c,0x744a46];
for(let i=0;i<660;i++){
let a=rnd()*pi*2,D=115+rnd()*260,x=D*S(a),z=D*C(a),w=12+36*rnd(),h=(.22+.8*rnd())*D*(.18+.16*S(a*4)**2);
if(nearSite(x,z,w+9)||z>0&&Math.abs(x)<w+12)continue;
for(let j=0;j<5;j++)put(rock,palette[i%5],x+j*2,h*j*.19-22,z,w*(1-j*.12),h*(.56-j*.058),w*.85,a,.25*S(i),.14*j)}
for(let i=0;i<670;i++){
let x=rnd()*300-150,z=rnd()*380-140,w=1+11*rnd(),road=z>103&&Math.abs(x)<58;
if(nearSite(x,z,w)||Math.hypot(x,z)<42+w||z>0&&Math.abs(x)<w+8)continue;
put(rock,palette[i%5],x,road?-5:-22,z,w,w*(road?.78:1.23),w,rnd()*3,rnd(),rnd())}
for(let [x,z] of [[-83,25],[78,42],[0,-94]]){
ring(steel,x,-11,z,15,24,1,12);band(x,z,1,15,3);ring(steel,x,3,z,16,1);
for(let j=0;j<4;j++){ring(lit,x,3.6,z,11-j*.16,.08);ring(steel,x,3.65,z,10,.09)}
stack(x+8,z,4,2,9);stack(x-8,z,4,2,9);
if(x<0){ring(silver,x,10,z,1,12);put(new T.SphereGeometry(7,24,10,0,2*pi,2.15,.99),silver,x,20,z,1,1,1,0,.55)}

if(!x)for(let i=0;i<16;i++)put(gem,0x8e58dc,rnd()*10-5,6,z+rnd()*10-5,1,4+10*rnd(),1,0,rnd()-.5)}
const torus=(k,x,y,z,R,w,vertical=false)=>put(geo['t'+R+w]??=new T.TorusGeometry(R,w,8,72),k,x,y,z,1,1,1,0,0,vertical?0:pi/2);
for(let [x,z] of [[-83,25],[78,42],[0,-94]]){torus(lit,x,3.75,z,12,.09);torus(violet,x,3.76,z,12.7,.14);radial(12,x,z,14,(X,Z,a)=>box(blue,X,3.72,Z,2,.1,.5,a))}
for(let x of [72,84]){box(steel,x,8,38,11.9,9,12);box(ink,x,7.5,44.1,10,7.5,.3);box(blue,x,12,44.24,9,.26,.4);for(let d of [-1,1])box(gold,x+d*5,7.8,44.5,.5,8,.6);torus(lit,x,3.79,49,4,.12)}
for(let j=0;j<2;j++){
let y=-100-110*j;
ring(ink,0,y-.6,0,42,1);ring(ink,0,y+16,0,44,1);
radial(48,0,0,j?31:22,(x,z,a,i)=>{
box(steel,x,y+7,z,5.1,18,1,a);
if(j){put(rock,0x331f43,x*.89,y+6,z*.89,6,12,5,a,.3);return}
box(gold,x*.95,y+7,z*.95,.3,16,.3,a);
box(violet,x*.94,y+9,z*.94,1.75,.32,.32,a);
box(steel,x*.56,y+14,z*.56,1,1,17,a);box(i%2?lit:blue,x*.57,y+13.46,z*.57,.13,.1,13,a);
if(i%4==0)stack(x*.87,z*.87,y,1.4,10)
});
if(!j){
for(let i=0;i<4;i++){ring(steel,0,y+i*.32,0,6-i,.3);torus(i%2?violet:gold,0,y+.16+i*.32,0,5.92-i,.1);torus(i%2?blue:violet,0,y+13-i*.25,0,6-i,.12)}
for(let i=1;i<5;i++)torus(gold,0,y-.06,0,6+i*3,.055);
put(gem,0x885bf6,0,y+6,0,2.2,4.6,2.2);
for(let i=0;i<3;i++)put(new T.TorusGeometry(3.6,.045,8,70),i?violet:lit,0,y+6,0,1,1,1,i*2,0,.88);
}else{
ring(0x672236,0,y+.2,0,33,.2);
for(let i=0;i<350;i++){let x=rnd()*44-22;if(Math.abs(x)>5)put(rock,i%5?0x311a37:'#ff762e',x,y+.36,rnd()*39-19,rnd()*2,.32,2,rnd())}
for(let d of [-1,1])for(let i=0;i<14;i++){box(ink,d*3.3,y+2,2*i-6,.55,2,.7);box(gold,d*3.3,y+3,2*i-6,.64,.18,.78);box(lit,d*3.3,y+3.13,2*i-6,.42,.18,.48)}

for(let i=0;i<42;i++)put(gem,i%4?0x7445ac:violet,rnd()*15-7,y+2,-10-rnd()*6,1,3+rnd()*10,1,0,rnd()-.5);
for(let z=-12;z<=22;z+=2){box(steel,0,y+1,z,7,1.2,1.95);for(let d of [-1,1]){box(gold,d*3.3,y+2,z,.4,1.6,.4);box(lit,d*3.3,y+2.84,z,.19,.12,2)}}
for(let i=0;i<6;i++)torus([gold,ink,violet,steel,lit,ink][i],0,y+3,-4,4+i*.45,i%2?.42:.11,true);
}}
for(let z of [175,242]){
for(let d of [-1,1]){box(steel,9*d,5,z,4,13,6);box(blue,9*d,10,z,4.3,.35,6.3);box(gold,5.8*d,7.3,z,1,6,2,0,-d*.74)}
box(ink,0,10,z,20,2,3);box(lit,0,10,z-1.6,16,.21,.2);put(gem,lit,0,10,z-2,1.6,2,.7)}
for(let z of [164,224,276])for(let d of [-1,1])put(rock,0x614049,d*30,0,z,21,29,29,.15,.1)
ring(steel,0,65,0,3,1,.5);ring(gold,0,67,0,.24,4,.04);
for(let x of [72,84]){
for(let i=0;i<12;i++)box(i%3?steel:0x50536b,x,4+i*.57,44.31,9.65,.51,.15);
for(let d of [-1,1]){
box(gold,x+4*d,9.95,44.6,.52,3.3,.7,d*0,d*.76);
box(lit,x+d*4.77,7.4,44.59,.1,4.6,.21);
for(let i=0;i<6;i++)box(i%2?gold:ink,x+5*d,4+i*.54,44.8,.77,.47,.24,0,.22);
box(blue,x+d*1.1,6.7,44.47,1.7,.11,.2);
box(silver,x+d*.8,3.8,49,.39,.05,3)}
box(silver,x,3.81,49,1.5,.05,.4);box(ink,x,7,44.44,.12,7,.22);
box(steel,x,11.3,44.4,6,1.2,.6);box(lit,x,11.3,44.73,4,.19,.1)}
for(let j=0;j<3;j++)torus(j==1?blue:gold,-83,13+j*.3,25,1.2,.12);
for(let j=0;j<20;j++){let a=j*pi/10;box(gold,13*S(a),12.98,13*C(a),.3,.1,4,a)}
for(let [g,k,mats] of batches.values()){
let mat=typeof k=='string'?new T.MeshBasicMaterial({color:k}):new T.MeshStandardMaterial({color:k,roughness:.53,metalness:.23,flatShading:true,side:T.DoubleSide});
mat.customProgramCacheKey=()=>g==rock?'cliff':'metal';if(typeof k!='string')mat.onBeforeCompile=sh=>{
sh.vertexShader='varying vec3 worldP;\n'+sh.vertexShader.replace('#include <project_vertex>','worldP=(instanceMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>');
sh.fragmentShader='varying vec3 worldP;\n'+noise+sh.fragmentShader.replace('#include <color_fragment>',`
#include <color_fragment>
vec2 coord=worldP.xz+worldP.y*vec2(.49,1.6);
float fleck=n(coord*32.);
diffuseColor.rgb*=.78+.35*fleck;
`+(g==rock?`
float grit=fb(coord*1.23);
float vein=fb(vec2(coord.x*.25,worldP.y*.76+grit*1.3));
diffuseColor.rgb*=.14+1.8*grit*grit+vein*.85;
diffuseColor.rgb+=vec3(.61,.091,.014)*pow(clamp((-mod(worldP.y+50.,110.)+41.)/12.,0.,1.),3.);
`:''));
};
let mesh=new T.InstancedMesh(g,mat,mats.length);mats.forEach((m,i)=>mesh.setMatrixAt(i,m));s.add(mesh)}
function render(){sky.position.copy(c.position);r.render(s,c)}
ctrl.addEventListener('change',render);
onresize=()=>{c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix();r.setSize(innerWidth,innerHeight);ctrl.update();render()};onresize();



const views=[[2,5,124,0,24,0],[43,74,69,0,29,0],[0,-96,16,0,-94,0],[0,-205,16,0,-205,-6],[-83,11,50,-83,12,25],[78,10,68,78,6,43],[0,10,-70,0,8,-94],[0,5,149,0,4,184],[0,61,32,0,57,0],[0,16,26,0,20,0]];
addEventListener('keydown',e=>{let i='1234567890'.indexOf(e.key);if(i<0)return;let v=views[i];c.position.fromArray(v);ctrl.target.fromArray(v,3);ctrl.maxDistance=i==2||i==3?19:340;ctrl.update();render()});

