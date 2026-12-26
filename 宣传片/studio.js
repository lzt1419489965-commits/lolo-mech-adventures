// Offline shots share the game world, rig, timers, IK and enemy hit logic.
const {fps,totalFrames,cues:cue}=TL
const exportOnly=new URLSearchParams(location.search).has('render')
const W=+new URLSearchParams(location.search).get('width')||TL.width,H=W*9/16
r.setPixelRatio(1);r.setSize(W,H,false)
c.aspect=W/H;c.fov=57;c.updateProjectionMatrix()
const cine=new T.PerspectiveCamera(42,W/H,.032,1700)
const film=document.createElement('canvas');film.width=W;film.height=H;film.id='film'
document.body.append(film)
const gfx=film.getContext('2d',{alpha:false})
const sunEdge=new T.DirectionalLight(0xffc782,2.35)
sunEdge.position.set(-5,3,-3);s.add(sunEdge)
const steelEdge=new T.DirectionalLight(0xb2dcff,.8)
steelEdge.position.set(3,2,1);s.add(steelEdge)
const keyLight=new T.PointLight(0xffa650,0,9,2);s.add(keyLight)
const filmHeroShadow=hero.children.find(o=>o.material===shade)
const actor=group(s),stand=body.clone(),role={}
actor.add(stand)
stand.traverse(o=>{if(o.name)role[o.name]=o})
const airCrew=group(s),flightHero=makeChopper(airCrew)
airCrew.visible=false
const stunt=makeCycloneMotion(actor,stand,role,cine)
const zero=V(),up=V(0,1,0)
// A depth-tested moving wave follows the reach of the game's sweep.
const pulse=group(s)
const sheets=[]
for(let i=0;i<4;i++){
 const g=new T.PlaneGeometry(2,2,72,1)
 const m=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false,
   uniforms:{amount:{value:1}},
   vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform float amount;varying vec2 coord;void main(){
   float u=abs(coord.y-.5)*2.,a=pow(1.-u,3.);
   vec3 col=vec3(1.,.28,.034)*a+vec3(.9,.8,.32)*pow(1.-u,36.);
   gl_FragColor=vec4(col,amount*smoothstep(0.,.12,min(coord.x,1.-coord.x)));}`})
 const ribbon=mesh(pulse,g,m);ribbon.frustumCulled=false;sheets.push(ribbon)
}
function rollWave(d,f){
 pulse.visible=true
 sheets.forEach(({geometry,material},j)=>{
   const p=geometry.attributes.position
   for(let i=0;i<=72;i++){
     const q=i/36-1,x=q*(2.6+.24*d),y=1.32+j*.25+.24*Math.sin(q*pi+.74*j),z=105-d+q*q*2.6+.19*j
     p.setXYZ(i,x,y+.55,z);p.setXYZ(i+73,x,y-.55,z)
   }
   p.needsUpdate=true;material.uniforms.amount.value=smooth(0,5,f-977)*(1-j*.12)
 })
}
const filmState={at:-1,seed:34,mode:'',step:0,cam:null,joints:null,origin:null}
const filmSeed=()=>((filmState.seed=(Math.imul(1664525,filmState.seed)+1013904223)>>>0)/4294967296)
const anchor=(obj)=>obj.getWorldPosition(V())
const D=pi/180
const power=x=>1-Math.pow(1-clamp(x),3)
function look(eye,point,fov,roll=0){
 cine.fov=fov;cine.position.copy(eye);cine.up.set(0,1,0);cine.lookAt(point)
 cine.rotateZ(roll*D);cine.updateProjectionMatrix();cine.updateMatrixWorld()
 return cine
}
function shot(target,x,y,z,fov,roll=0){
 return look(target.clone().add(V(x,y,z)),target,fov,roll)
}
function renderView(cam,joints=bones){
 filmState.cam=cam;filmState.joints=joints
 drawWorld(cam)
}
function mode(name){
 if(filmState.mode===name)return
 filmState.mode=name
 filmState.seed=73;filmState.step=0
 reset();lastAttack=-1
 hero.visible=true;body.visible=true;body.position.set(0,-asset[0]*scale,0)
 hero.rotation.set(0,0,0);actor.visible=false;filmHeroShadow.visible=false
 for(const d of drones){d.root.visible=false;d.mark.visible=false}
 for(const t of trails)t(0)
 whirlwind.visible=false
}
function opening(f){
 mode('open');hero.visible=false
 const t=f/45
 const origin=V(0,0,93)
 for(let i=0;i<3;i++){
   const d=drones[i],side=[0,-1,1][i],z=side===0?0:-4.8
   d.root.visible=true;d.root.position.set(side*3.25,.07,origin.z+z+t*5)
   d.a.position.y=2.3+side*.25+.16*Math.sin(t*7+i);d.a.rotation.set(.03,.09*side,.11*Math.sin(i+t*5))
   d.blades.forEach(b=>b.rotation.y=f*.92)
 }
 const u=power(t)
 const aim=origin.clone().add(V(0,2.9+t*.7,t*5))
 const cam=shot(aim,1.9-t*2,-1.9+.66*u,5+t*6,49-4*t,-5+t*6)
 renderView(cam,null)
}
function pilot(f){
 mode('pilot');hero.visible=true;actor.visible=false
 const u=(f-cue.transform)/fps, flySec=(f-45)/fps, tm=Math.max(0,u)
 formTime=tm;form=tm>0?'unfolding':'flight'
 const descent=smooth(9.6,12.85,tm)
 const y=mix(9,.07,descent)+.13*Math.sin(f*.057)*(1-descent)
 const z=tm>0?76+4*tm-2*smooth(9,12.8,tm)*tm:76+flySec*9.4-37.91
 pos.set(0,y,z);hero.rotation.set(0,0,0)
 body.position.set(0,-asset[0]*scale,0)
 sampleTransform(tm)
 if(u<0){
   hero.visible=false;airCrew.visible=true
   const craft=flightHero(67+f%15,cine)
   craft.position.set(0,0,0);craft.scale.setScalar(.412)
   craft.rotation.set(.023,.0,.0)
   const hub=craft.getObjectByName('腰轴')
   const rotor=hub.children.find(obj=>obj.children.some(part=>part.name==='左旋翼刀'))
   if(rotor)rotor.rotation.z=-f*.78
   airCrew.position.copy(pos).add(V(0,1.7,0))
   airCrew.rotation.set(.11,-.095+.13*Math.sin(f*.048),.11*Math.cos(f*.057))
 }
 filmHeroShadow.visible=tm>12.6
 const waist=anchor(bones['腰轴'])
 const p=pos.clone().add(V(0,1.7,0))
 let cam
 if(f<113){
   const v=(f-45)/68
   const q=smooth(0,1,v)
   airCrew.position.y+=3.5*(1-q);airCrew.position.x=-5+5*v
   const target=airCrew.position.clone().add(V(1.32-1.25*v,.2-.32*v,0))
   cam=look(V(3.4-1.72*v,7.3+1.2*v,66.8-1.7*v),target,34-3*v,4-7*v)
 }else if(f<166){
   const v=(f-113)/53
   cam=shot(p.clone().add(V(0,.08,.04)), -4.5+3.9*v,.2+.42*v,5.44-1.95*v,36-3*v,-3+6*v)
 }else if(tm<9.25){
   const [start,end,name,x1,z1,y1]=shotList.find(([,cut])=>tm<cut)
   const a=(tm-start)/(end-start)
   const target=anchor(bones[name])
   if(name==='腰轴')target.y+=.48
   if(name==='座舱翻转轴')target.y+=.29
   const v=V(x1,y1-.22*a,z1).multiplyScalar(1.04+.065*a)
   v.applyAxisAngle(up,(a-.5)*.134)
   cam=look(target.clone().add(v),target,54-3*a,((start>.1?1:-1)*2.4)*(a-.5))
 }else{
   const v=(tm-9.25)/3.75
   const angle=mix(1.02,-.43,smooth(0,.86,v))
   const dist=5.9+3.4*Math.sin(v*pi)
   const focus=waist.clone().add(V(0,.08+.22*Math.sin(v*pi),0))
   cam=shot(focus,Math.sin(angle)*dist,-1.15+1.2*Math.sin(pi*v),Math.cos(angle)*dist,42-4*v,-4+8*v)
   const wind=smooth(9.97,10.69,tm)*(1-smooth(11.89,12.78,tm))
   whirlwind.visible=wind>0;whirlwind.position.copy(pos);whirlwind.rotation.y=tm*10
   whirlwind.scale.setScalar(.7+.45*wind);windMaterial.opacity=.42*wind
 }
 renderView(cam)
}
function gameShot(f,impact){
 const name=impact?'impact':'fight'
 const slow=(f-cue.impact)/30
 const n=impact?Math.round(240*(.157*slow+.116*smooth(1.31,1.85,slow)))+1:2*(f-cue.combat)+1
 if(filmState.mode===name&&filmState.step>n)filmState.mode=''
 if(filmState.mode!==name){
   mode(name)
   for(const d of drones){d.root.visible=true;d.mark.visible=false}
   hero.rotation.y=pi;filmHeroShadow.visible=true;started=true
   if(impact){ultimate.begin();ultimate.skip()}
   else{keys.KeyW=true;keys.ShiftLeft=true;fire=true;mouse.set(-.14,-.08)}
 }
 while(filmState.step<n){tick(impact?1/240:1/60);filmState.step++}
 for(const d of drones)d.mark.visible=false
 const u=(n-1)/60
 if(impact){
   const a=smooth(.02,2.36,slow)
   const p=pos.clone().add(V(.78*a,1.73+.29*a,-3-10*a))
   const cam=look(pos.clone().add(V(3.26-7.6*a,2.13+1.42*a,6.1-13.35*a)),p,48+3*a,4-8*a)
   filmState.wave=slow*7.22+5.32*smooth(1.31,1.85,slow);rollWave(filmState.wave,f)
   renderView(cam)
 }else{
   const a=u/2.9
   const p=pos.clone().add(V(0,1.86,-.94))
   const cam=shot(p,mix(-2.25,1.95,a),.06+.6*Math.sin(a*pi),6.9-.7*a,52-5*a,-3+6*a)
   renderView(cam)
 }
}
function portrait(f,end){
 mode(end?'end':'pose')
 hero.visible=false;actor.visible=true;stand.visible=true
 const a=clamp((f-(end?cue.identity:cue.challenge))/(end?222:69))
 cine.fov=40;cine.updateProjectionMatrix()
 stunt.pose(end?195.5+5*a:clamp((f-cue.challenge)/69)*3)
 actor.quaternion.identity();actor.position.set(0,0,98)
 const mast=end&&f>=cue.mark
 const orient=mast?.68:0
 actor.rotation.y=(end?-.17+.08*a:.08)+orient
 const base=anchor(role['腰轴'])
 actor.position.add(V(0,(mast?12.4:1.43)+.027*Math.sin(f*.076),98).sub(base))
 const head=anchor(role['颈部旋转'])
 head.y+=.13
 let cam
 if(!end){
   const v=power(a)
   const p=head.clone().add(V(0,-.34+.12*v,0))
   cam=shot(p,1.37-1.85*a,-.46,4.42-1.92*v,37-3*a,-3+5*a)
 }else{
   const t=f-cue.identity,b=clamp(t/103)
   if(t<103){
     const p=head.clone().add(V(0,-.08-.41*b,0))
     cam=shot(p,-.68+1.86*b,-.25-.63*b,1.45+2.36*b,33+3*b,1-3*b)
   }else{
     const v=clamp((t-103)/119),ease=power(v)
     const p=head.clone().add(V(1.08-.06*ease,-.34-.07*ease,0).applyAxisAngle(up,orient))
     const v1=V(.3-.64*ease,-1.1+.2*ease,4.22-.49*ease).applyAxisAngle(up,orient)
     cam=look(p.clone().add(v1),p,34,0)
   }
 }
 renderView(cam,role)
}
function filmSkill(cam,world,pivot,joints,flight,f){
 cam.rotateZ(D*(f<45?-1.4:2.4*Math.sin(f/18)))
 cam.fov*=f<44?.935:f>=45&&f<100?1.04:f>143&&f<220?.925:1
 cam.updateProjectionMatrix()
 renderView(cam,flight.visible?null:joints)
}
function frame3d(f){
 const q=cue
 filmState.at=f
 airCrew.visible=false;pulse.visible=false
 sunEdge.intensity=2.35;keyLight.intensity=0
 const shock=(fr,n=5)=>Math.max(0,1-Math.abs(f-fr)/n)**2
 const light=shock(444,14)+shock(542,10)+shock(q.skill+38)+shock(q.skill+196)+shock(q.skill+212)+shock(q.skill+239,10)
 keyLight.position.set(0,2,108);keyLight.intensity=light*125
 if(f<45)opening(f)
 else if(f<q.combat)pilot(f)
 else if(f<q.challenge)gameShot(f,false)
 else if(f<q.skill)portrait(f,false)
 else if(f<q.impact){
   if(filmState.mode!=='skill'){
     mode('skill');hero.visible=true;filmHeroShadow.visible=true;pos.set(0,.061,105)
     tick(0);ultimate.begin()
   }
   window.seekSkill(f-q.skill)
 }else if(f<1033)gameShot(f,true)
 else if(f<q.identity){
   mode('strike');hero.visible=false;actor.visible=true;stand.visible=true
   const a=(f-1033)/35
   stunt.pose(240+a*8);actor.quaternion.identity();actor.position.set(0,0,98);actor.rotation.y=.1
   actor.position.add(V(0,1.37+.045*a,98).sub(anchor(role['腰轴'])))
   const head=anchor(role['颈部旋转'])
   renderView(shot(head.clone().add(V(0,-.26,0)),-1.38+.86*a,.06-a*.5,4.13+.79*a,43,-4+4*a),role)
 }
 else portrait(f,true)
}
