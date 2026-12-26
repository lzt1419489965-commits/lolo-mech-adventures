const fs=require('fs'),read=f=>fs.readFileSync(f+'.js','utf8'),write=(f,s)=>fs.writeFileSync(f+'.js',s);
let s=read('finish').replace('uniform sampler2D depthSun;',`uniform sampler2D depthSun;
uniform sampler2D reflection;uniform float plane,pass;uniform mat4 mirrorVP;`).replace('vec3 V=','if(pass>.5&&w.y<plane+.095)discard;vec3 V=')
.replace('rgb*=.8+.14*fb(w.xz*1.7)+grain*.1;',`rgb*=.83+.14*fb(w.xz*1.7)+grain*.075;
if(pass<.5&&abs(w.y-plane)<.095&&normal.y>.9){
vec4 u=mirrorVP*vec4(w,1.);vec2 uv=u.xy/u.w*.5+.5;
vec2 shift=.007*vec2(n(w.xz*6.)-.5,grain-.5);uv+=shift;
vec3 refl=texture2D(reflection,uv).xyz*.36;
for(int a=0;a<4;a++)refl+=.16*texture2D(reflection,uv+vec2(cos(float(a)*1.57),sin(float(a)*1.57))*.005).xyz;
rgb=mix(rgb,refl,(.095+.31*inside+.065*rim)*(.51+.66*grain));}
if(plane>3.&&w.y>3.4)rgb+=vec3(.142,.116,.095)*max(0.,normal.y);
if(inside>.3)rgb*=vec3(.76,.74,.95);
if(mine>.5)rgb*=.57;`)
.replace('function assemble(){',`const mirror=new T.WebGLRenderTarget(512,288), mirrorCam=new T.PerspectiveCamera();
const surface={reflection:{value:null},plane:{value:-500},pass:{value:0},mirrorVP:{value:new T.Matrix4()}};
function assemble(){`).replace('uniforms:{sunVP','uniforms:{...surface,sunVP')
.replace('function render(){sky.position.copy(c.position);r.render(s,c)}',`function render(){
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
sky.position.copy(p);r.render(s,c)}`);
write('finish',s);
write('views',read('views').replace('1.7,3.85,111,0,20.4,0,54','-.6,2.96,107,1,20.1,0,54').replace('.8,3.05,43,0,4.4,24,58','.7,2.62,44.3,0,4.64,24,58').replace('.6,2.87,15.5,0,4.3,0,69','.3,2.41,16.1,0,4.68,0,66').replace('-81.5,6.25,43,-82,8.1,26,60','-82,5.84,46,-81.25,5.94,26,57').replace('78.1,6.23,66,78,6.93,42,56','77.7,5.52,65,78,7.33,42,55').replace('.2,6.4,-80,0,8,-94,58','3.19,5.65,-76,1.01,7.76,-94,58').replace('.4,-205.9,18,0,-205.4,-5,58','.38,-206.47,18,0,-205.15,-5,58').replace('3.05,13.52,25.5,-4.5,16.6,8.1,65','1.3,13.14,24.3,2.6,16.82,7.7,68').replace('1,4.3,220,0,3.1,272,56','2.81,3.14,223,0,4.27,279,60').replace('-28.48,2.55,7.66,-19.92,3.77,21.5,60','-26.11,2.29,9.85,-18,3.84,20.3,64'));

