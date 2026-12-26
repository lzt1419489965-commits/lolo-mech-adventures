const surfaceVert=`
varying vec3 w,N,paint; varying vec4 shadowPos;
uniform mat4 sunVP;
void main(){
mat3 m=mat3(instanceMatrix);
N=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
w=(instanceMatrix*vec4(position,1.)).xyz;
shadowPos=sunVP*vec4(w+N*.13,1.);
paint=instanceColor;
gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
const surfaceFrag=noise+`
varying vec3 w,N,paint;varying vec4 shadowPos;uniform sampler2D depthSun;
uniform sampler2D reflection;uniform float plane,pass;uniform mat4 mirrorVP;
float visibility(){
vec3 q=shadowPos.xyz*.5+.5;
if(max(abs(q.x-.5),abs(q.y-.5))>.498)return 1.;
float v=0.;
for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
v+=step(q.z-.00032,texture2D(depthSun,q.xy+vec2(float(i),float(j))/2048.).r);
}return .26+.74*v/9.;}
void main(){
if(pass>.5&&w.y<plane+.095)discard;vec3 V=normalize(cameraPosition-w),normal=normalize(N);if(!gl_FrontFacing)normal=-normal;
float dist=length(w-cameraPosition),sunDist=length(-V-sun);
vec3 rgb=sqrt(paint);
float inside=1.-smoothstep(17.,22.,length(w.xz));inside*=1.-smoothstep(9.,10.2,w.y);
float mine=1.-step(-100.,w.y);
vec2 p=w.xz+w.y*vec2(.68,1.42);
float grain=n(p*38.);
float rim=pow(1.-abs(dot(normal,V)),3.);
float vis=visibility();
vec3 L=normalize(vec3(-.7,.61,-.88));
float dl=max(dot(normal,L),0.);
#ifdef cliff
vec2 cliffUV=w.xz+vec2(w.y*.19,-w.y*.27);
float fracture=fb(cliffUV*.67);
float strata=fb(vec2((w.x+w.z)*.17,w.y*1.44+.9*fracture+.55*fb(w.xz*.19)));
float vein=abs(fracture-.49);
float fleck=fb(p*7.);
float rough=.46*strata+.46*fracture+.36*fleck;
vec3 s=vec3(dFdx(rough),dFdy(rough),.0);
normal=normalize(normal+vec3(s.x,s.y,-s.x)*.88);
dl=max(dot(normal,L),0.);
rgb*=vec3(.54,.55,.66)+dl*vis*vec3(.83,.79,.72)+normal.y*.18;
rgb*=.38+rough*.93+grain*.052;
rgb*=.87+.13*smoothstep(.0,.052,vein);
rgb+=vec3(.24,.18,.15)*pow(max(0.,normal.y),4.)*(.4+strata)*vis;
rgb+=vec3(.18,.12,.1)*rim*vis;
rgb+=vec3(.62,.15,.035)*pow(clamp((-w.y-8.)/13.,0.,1.),2.)*(1.-mine);
#else
float spec=pow(max(dot(normal,normalize(L+V)),0.),38.);
vec3 R=reflect(-V,normal);
float band=exp(-abs(R.y-.18)*12.);
float stripe=pow(abs(sin(atan(R.x,R.z)*4.2)),22.);
float shadowed=1.-vis;
vec3 ambient=vec3(.70,.71,.87)+normal.y*.17;
rgb*=ambient+vec3(.68,.57,.42)*dl*vis;
rgb+=vec3(1.,.76,.54)*spec*vis*.45;
rgb+=(vec3(.21,.18,.16)*band+vec3(.13,.14,.22)*stripe+vec3(.22,.20,.26)*rim)*(.33+.67*vis);
rgb*=.91+.061*grain+.07*n(p*1.4);
rgb*=.85+.15*vis;
#ifdef road
vec2 f=abs(fract(w.xz/vec2(2.65,3.)+.5)-.5);
rgb=mix(rgb,sqrt(paint)*(.72+dl*.35*vis)+vec3(.08,.05,.015)*vis,.74);
rgb*=.7+.3*smoothstep(.0,.009,min(.5-f.x,.5-f.y));
rgb*=.83+.14*fb(w.xz*1.7)+grain*.075;
if(pass<.5&&abs(w.y-plane)<.095&&normal.y>.9){
vec4 u=mirrorVP*vec4(w,1.);vec2 uv=u.xy/u.w*.5+.5;
vec2 shift=.007*vec2(n(w.xz*6.)-.5,grain-.5);uv+=shift;
vec3 refl=texture2D(reflection,uv).xyz*.36;
for(int a=0;a<4;a++)refl+=.16*texture2D(reflection,uv+vec2(cos(float(a)*1.57),sin(float(a)*1.57))*.005).xyz;
rgb=mix(rgb,refl,(.095+.31*inside+.065*rim)*(.51+.66*grain));}
if(plane>3.&&w.y>3.4)rgb+=vec3(.142,.116,.095)*max(0.,normal.y);
if(inside>.3)rgb*=vec3(.76,.74,.95);
if(mine>.5)rgb*=.57;
rgb*=1.-.26*smoothstep(4.,6.6,abs(w.x))*(1.-step(7.,abs(w.x)));
#endif
#ifdef gem
rgb=rgb*vec3(.92,.8,1.18)+vec3(.38,.22,.54)*(rim+.15*grain+.13)+vec3(.14,.06,.17)*sin(w.y*1.3+w.x*.6);
#endif
#endif
if(inside>0.){float h=length(w.xz);rgb*=1.-.18*inside;
rgb+=inside*vec3(.38,.115,.67)*exp(-h*.14)*(.58+.35*sin(w.y*.84));}
if(mine>0.){
rgb*=vec3(.71,.48,.97);rgb+=vec3(.47,.14,.021)*exp(-abs(w.y+209.8)*.47)*smoothstep(2.6,6.2,abs(w.x));
rgb=mix(rgb,vec3(.22,.116,.32),smoothstep(5.,55.,dist)*.88);}
#ifndef cliff
#ifdef lamp
rgb=sqrt(paint);
#endif
#endif
if(mine<.5){
float haze=1.-exp(-.000018*dist*dist);
float mist=clamp((.4-w.y)/21.,0.,1.)*smoothstep(15.,80.,dist);
vec3 fog=mix(vec3(.7,.47,.51),vec3(1.,.79,.63),exp(-sunDist*sunDist*3.6));
float aerial=smoothstep(40.,65.,cameraPosition.y)*smoothstep(28.,180.,dist);rgb=mix(rgb,fog,min(.96,haze*.88+aerial*.54));rgb=mix(rgb,vec3(1.,.42,.22),mist*.51);
rgb+=exp(-sunDist*sunDist*12.)*vec3(.43,.28,.16)*smoothstep(4.,158.,dist);}
gl_FragColor=vec4(rgb,1.);}`;
const mirror=new T.WebGLRenderTarget(512,288), mirrorCam=new T.PerspectiveCamera();
const surface={reflection:{value:null},plane:{value:-500},pass:{value:0},mirrorVP:{value:new T.Matrix4()}};
function assemble(){
let mats={};
for(let [g,mode,M,K] of batches.values()){
let mat=mats[mode]??=new T.ShaderMaterial({defines:{[mode]:1},side:T.DoubleSide,uniforms:{...surface,sunVP:{value:shadowMatrix},depthSun:{value:shadow.depthTexture},pattern:{value:tex}},vertexShader:surfaceVert,fragmentShader:surfaceFrag});
let mesh=new T.InstancedMesh(g,mat,M.length);M.forEach((m,i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,K[i])});s.add(mesh)}
const shadowMat=new T.MeshBasicMaterial({side:T.DoubleSide});
s.overrideMaterial=shadowMat;r.setRenderTarget(shadow);r.render(s,lightCam);r.setRenderTarget(null);s.overrideMaterial=null;
createLights()}
assemble();
function render(){
let p=c.position,rad=hyp(p.x,p.z),y=p.y>1&&p.y<10&&rad<23?-.03:p.y>4&&p.y<12&&rad>44&&rad<105?3.62:-500;
surface.plane.value=y;
if(y>-400){
mirrorCam.copy(c);mirrorCam.position.y=2*y-p.y;
let target=ctrl.target.clone();target.y=y*2-target.y;
mirrorCam.up.set(0,-1,0);mirrorCam.lookAt(target);mirrorCam.updateMatrixWorld();
surface.mirrorVP.value.multiplyMatrices(mirrorCam.projectionMatrix,mirrorCam.matrixWorldInverse);
surface.pass.value=1;surface.reflection.value=null;
sky.position.copy(mirrorCam.position);r.setRenderTarget(mirror);r.render(s,mirrorCam);r.setRenderTarget(null);
surface.pass.value=0;surface.reflection.value=mirror.texture}
sky.position.copy(p);r.render(s,c)}
let pending=false,updating=false;ctrl.addEventListener('change',()=>{if(!pending&&!updating){pending=true;requestAnimationFrame(()=>{pending=false;render()})}});
function resize(){c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix();r.setPixelRatio(Math.min(devicePixelRatio,1.65,2100/Math.max(innerWidth,innerHeight)));r.setSize(innerWidth,innerHeight);render()}
function choose(i){
updating=true;let v=views[i];c.position.fromArray(v);ctrl.target.fromArray(v,3);c.fov=v[6]||55;ctrl.maxDistance=i===6?42:i===2?19:410;ctrl.minDistance=.32;c.updateProjectionMatrix();ctrl.update();updating=false;render()}
addEventListener('keydown',e=>{let key=e.key.toLowerCase(),i='qwertyuiopas'.indexOf(key);if(i<0)i=[7,0,12,2,6,3,4,5,8,10]['0123456789'.indexOf(key)];if(i>=0)choose(i)});
addEventListener('resize',resize);const fromLink=()=>choose(Math.max(0,'qwertyuiopas'.indexOf(location.hash.slice(1).toLowerCase())));addEventListener('hashchange',fromLink);c.aspect=innerWidth/innerHeight;r.setPixelRatio(Math.min(devicePixelRatio,1.65,2100/Math.max(innerWidth,innerHeight)));r.setSize(innerWidth,innerHeight);fromLink();





