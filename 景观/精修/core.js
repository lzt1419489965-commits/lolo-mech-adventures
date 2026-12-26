import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const s=new T.Scene(),c=new T.PerspectiveCamera(55,1,.085,1700),r=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
document.body.append(r.domElement);
const ctrl=new OrbitControls(c,r.domElement);
let state=8126;
const rnd=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296),pi=Math.PI,S=Math.sin,C=Math.cos,abs=Math.abs,hyp=Math.hypot,clamp=x=>Math.max(0,Math.min(1,x)),mix=(x,y,t)=>x+(y-x)*t,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const pixels=Uint8Array.from({length:256*256},()=>rnd()*256),tex=new T.DataTexture(pixels,256,256,T.RedFormat);
tex.minFilter=tex.magFilter=T.LinearFilter;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.needsUpdate=true;
function n(x,y){
let X=Math.floor(x),Y=Math.floor(y),a=smooth(0,1,x-X),b=smooth(0,1,y-Y),v=(u,w)=>pixels[((Y+w&255)<<8)+(X+u&255)]/255;
return mix(mix(v(0,0),v(1,0),a),mix(v(0,1),v(1,1),a),b)}
function fb(x,y,N=5){let f=0,a=.53;while(N--){f+=a*n(x,y);[x,y]=[1.63*x-1.27*y,1.27*x+1.63*y];a*=.5}return f}
const noise=`
uniform sampler2D pattern;
float n(vec2 p){vec2 f=fract(p);return texture2D(pattern,(floor(p)+f*f*(3.-2.*f)+.5)/256.).r;}
float fb(vec2 p){float a=.53,v=0.;for(int i=0;i<6;i++){v+=a*n(p);p=mat2(1.63,1.27,-1.27,1.63)*p;a*=.5;}return v;}
const vec3 sun=vec3(-.55,.23,-.803);
`;
const vertexShader='varying vec3 w; void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}';
function shader(g,body){let m=new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{pattern:{value:tex}},vertexShader,fragmentShader:'varying vec3 w;'+noise+'void main(){'+body+'}'}));s.add(m);return m}
const sky=shader(new T.SphereGeometry(1100,42,24),`
vec3 d=normalize(w-cameraPosition);float h=max(.001,d.y),l=length(d-sun);
vec2 p=vec2(d.x-d.z*.45,d.z+d.x*.45)/(h+.19)*2.05+27.4;
float f=fb(p*.64+fb(p*.85+3.)*1.87);
f+=.14*(fb(p*4.+f*3.)-.5);
vec3 col=mix(vec3(1.,.69,.5),vec3(.34,.18,.46),smoothstep(.08,.65,h));
vec3 edge=mix(vec3(1.,.53,.34),vec3(.86,.295,.37),smoothstep(.12,.46,h));
vec3 cloud=mix(edge,vec3(.28,.135,.39),smoothstep(.435,.606,f));
cloud+=vec3(.11,.03,.02)*(fb(p*7.)-.5);
col=mix(col,cloud,smoothstep(.30,.47,f)*smoothstep(.03,.28,h));
col=mix(col,vec3(1.,.81,.69),.93*exp(-l*l*3.6));
col+=vec3(.51,.43,.32)*exp(-l*6.8)+.46*(1.-smoothstep(.035,.04,l));
gl_FragColor=vec4(col,1.);`);
function lava(y,W){
shader(new T.PlaneGeometry(W,W).rotateX(-pi/2).translate(0,y,0),`
vec2 q=w.xz*.24;float f=fb(q+fb(q*2.));float a=abs(f-.5);
vec3 col=mix(vec3(1.,.91,.53),vec3(1.,.32,.033),smoothstep(0.,.022,a));
col=mix(col,vec3(.29,.075,.09)*(.7+n(q*12.)),smoothstep(.016,.071,a));gl_FragColor=vec4(mix(col,vec3(.92,.48,.37),smoothstep(40.,250.,length(w-cameraPosition))),1.);`)}
lava(-21,1350);lava(-209.8,84);
const shadow=new T.WebGLRenderTarget(2048,2048);
shadow.depthTexture=new T.DepthTexture(2048,2048);
const lightCam=new T.OrthographicCamera(-148,148,148,-148,.1,650);
lightCam.position.set(-144,132,-170);lightCam.lookAt(0,4,25);lightCam.updateMatrixWorld();
const shadowMatrix=new T.Matrix4().multiplyMatrices(lightCam.projectionMatrix,lightCam.matrixWorldInverse);
const batches=new Map(),o=new T.Object3D(),cube=new T.BoxGeometry(),bevel=new RoundedBoxGeometry(1,1,1,1,.078),gem=new T.OctahedronGeometry(1),geo={};
const steel=0x434566,ink=0x1b1e38,carbon=0x111427,gold=0xc87f38,brass=0xe6a75c,lit='#ffe399',blue='#9ce6ff',violet='#b080ff',purple='#9250ff',white='#fff4d2',silver=0xa4a9c0,iron=0x696783,road=0x494555;
function put(g,k,x,y,z,a,b,d,ry=0,rz=0,rx=0){
let mode=g.userData.kind||((typeof k=='string')?'lamp':k==road?'road':g===gem?'gem':'metal');
let key=g.uuid+mode+(y<-100?'underground':'');
if(!batches.has(key))batches.set(key,[g,mode,[],[]]);
o.position.set(x,y,z);o.scale.set(a,b,d);o.rotation.set(rx,ry,rz,'YXZ');o.updateMatrix();let B=batches.get(key);B[2].push(o.matrix.clone());B[3].push(new T.Color(k))}
const box=(...p)=>put(cube,...p),armor=(...p)=>put(bevel,...p),ring=(k,x,y,z,R,H,t=1,N=48)=>put(geo[t+'_'+N]??=new T.CylinderGeometry(t,1,1,N),k,x,y,z,R,H,R);
function radial(count,x,z,R,cb,off=0){for(let i=0;i<count;i++){let a=2*pi*i/count+off;cb(x+R*S(a),z+R*C(a),a,i)}}
const torus=(k,x,y,z,R,w,vertical=false)=>put(geo['t'+R+'_'+w]??=new T.TorusGeometry(R,w,6,72),k,x,y,z,1,1,1,0,0,vertical?0:pi/2);
function beam(k,x,y,z,u,v,w,width,depth=width){
let e=new T.Vector3(u-x,v-y,w-z),h=e.length();let q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),e.normalize()),a=new T.Euler().setFromQuaternion(q,'YXZ');box(k,(x+u)/2,(y+v)/2,(z+w)/2,width,h,depth,a.y,a.z,a.x)}
const lights=[];
function glow(x,y,z,size,col=violet,str=.55){lights.push([x,y,z,size,col,str])}
function createLights(){
const mat=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,
vertexShader:`attribute float strength; varying vec2 pos;varying vec3 tint;void main(){vec4 v=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);v.xy+=position.xy*instanceMatrix[0].x;v.z+=min(1.,instanceMatrix[0].x*.09);gl_Position=projectionMatrix*v;pos=position.xy*2.;tint=instanceColor*strength;}`,
fragmentShader:`varying vec2 pos;varying vec3 tint;void main(){float a=max(0.,1.-length(pos));gl_FragColor=vec4(tint*a*a*a,1.);}`});
let g=new T.PlaneGeometry(),m=new T.InstancedMesh(g,mat,lights.length);
g.setAttribute('strength',new T.InstancedBufferAttribute(new Float32Array(lights.map(a=>a[5])),1));
lights.forEach(([x,y,z,size,col],i)=>{m.setMatrixAt(i,new T.Matrix4().makeScale(size,size,1).setPosition(x,y,z));m.setColorAt(i,new T.Color(col))});s.add(m)}

