// The character, bridge and patrols are drawn together by the gameplay renderer.
// Frame 0 corresponds to 00:57.000 of the 30 fps motion reference.
function makeUltimate(){
 const world=group(s),pivot=group(world),flight=group(world),cam=new T.PerspectiveCamera(45,1,.05,1700)
 world.visible=false
 const fly=makeChopper(flight),joints={},model=body.clone()
 pivot.add(model)
 model.traverse(o=>{if(o.name)joints[o.name]=o})
 const motion=makeCycloneMotion(pivot,model,joints,cam)
 const driven=Object.keys(joints).filter(name=>/腰轴|颈部旋转|髋关节|膝关节|肩关节|肘关节|腕关节/.test(name))
 const sweep=makeSweep(),button=$('ultimate')
 const last=270
 let running=false,frame=0,recharge=0,stamp=0
 function display(){
   const label=recharge>0?Math.ceil(recharge)+' 秒':form==='robot'?'就绪':'机甲形态'
   if($('charge').textContent!==label)$('charge').textContent=label
   button.classList.toggle('charging',recharge>0||form!=='robot')
 }
 function begin(){
   if(running||state!=='play')return
   if(form!=='robot'){message('切换至机甲形态后可施放');return}
   if(recharge>0){message('闪电旋风劈冷却中');return}
   started=running=world.visible=true
   cd=combo=frame=hit=hurt=tip=0
   keys={};fire=drag=buffer=face=false;heading=yaw
   trails.forEach(fn=>fn(0))
   world.position.copy(pos);world.rotation.y=yaw
   body.visible=false;document.body.classList.add('casting')
   audio??=new AudioContext();audio.resume()
   stamp=performance.now()
 }
 function end(fireAttack){
   document.body.classList.remove('casting')
   body.visible=true;running=world.visible=false;frame=0
   if(fireAttack){
     recharge=8
     sweep.fire();cd=.39;weapon=2;combo=3;lastAttack=elapsed
   }
   display()
 }
 function paint(f){
   const airborne=smooth(35,49,f)*(1-smooth(249,last,f)),land=smooth(249,last,f)
   const flying=f>=45&&f<100
   pivot.visible=!flying;flight.visible=flying
   cam.aspect=c.aspect;cam.fov=mix(45,c.fov,land);cam.updateProjectionMatrix()
   const pitchAngle=mix(-.104,.07,airborne)
   const origin=V(0,mix(1.83,5.02,airborne),0)
   let dist=5.38
   if(flying){
     // The approaching helicopter follows the same axis as the bridge.
     const craft=fly(f<60?54+(f-45)*.4:f,cam)
     const p=craft.position
     const approach=smooth(45,96,f)
     const distance=Math.max(1.35,Math.min(12,-p.z*.38))
     p.multiplyScalar(distance/Math.max(.1,-p.z))
     p.x=mix(-.73,T.MathUtils.clamp(p.x,-4.3,4.3),smooth(45,60,f))
     p.y=mix(.83,T.MathUtils.clamp(p.y,-1.22,1.22),smooth(45,60,f))
     p.z=-mix(6.1,distance,smooth(45,60,f))
     craft.scale.setScalar(.38)
     dist=6.45-.72*approach
     flight.position.copy(origin).add(V(0,0,dist).applyAxisAngle(V(1,0,0),pitchAngle))
     flight.rotation.x=pitchAngle
   }else{
     const poseFrame=f<45?Math.min(f,42):f<113?mix(109,113,smooth(100,113,f)):f>249?249+smooth(249,last,f)*10:f
     motion.pose(poseFrame)
     const p=pivot.position
     dist=T.MathUtils.clamp(-p.z,3.15,7.3)
     // Leave room for both blade tips throughout the flips and the closing cut.
     if(f<45){
       p.y=mix(p.y,.57,smooth(36,41,f))
       p.x=mix(p.x,-.6,smooth(36,45,f))
       dist=5.38
     }else{
       p.x*=.85
       p.y=T.MathUtils.clamp(p.y,-.65,.61)
       if(f<113){p.y=mix(.62,.44,smooth(100,113,f));p.x-=.49*(1-smooth(100,113,f))}
       dist=mix(dist,Math.max(dist,3.95),smooth(236,239,f))
       dist=mix(dist,6.7,land)
       p.x=mix(p.x,0,land)
       p.y=mix(p.y,-.51,land)
     }
     if(cam.aspect<1.26)dist*=1.26/cam.aspect
     p.z=0
     p.applyAxisAngle(V(1,0,0),pitchAngle).add(origin)
     pivot.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),pitchAngle))
     pivot.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),pi*land))
   }
   const eye=origin.clone().add(V(0,0,dist).applyAxisAngle(V(1,0,0),pitchAngle))
   cam.position.copy(world.localToWorld(eye))
   cam.rotation.set(pitchAngle,yaw,0,'YXZ')
   if(land){cam.position.lerp(c.position,land);cam.quaternion.slerp(c.quaternion,land)}
   drawWorld(cam)
 }
 function release(){
   const t=8-recharge
   if(t>=.39||form!=='robot')return
   motion.pose(25-8*smooth(.01,.235,t))
   const strength=1-smooth(.225,.39,t)
   for(const name of driven)bones[name].quaternion.slerp(joints[name].quaternion,strength)
   body.position.y-=strength*.22
 }
 function advance(dt){
   if(!running){recharge=Math.max(0,recharge-dt);sweep.tick(dt);display();return false}
   frame+=dt*30
   if(frame>=last){end(true);return false}
   return true
 }
 function animate(){
   const now=performance.now(),dt=Math.max(0,(now-stamp)/1000)
   stamp=now
   if(!advance(dt))return false
   paint(frame);return true
 }
 if(DEBUG)window.seekSkill=f=>{if(!running)begin();frame=f;paint(frame)}
 display()
 return {get active(){return running},get frame(){return frame},get cooldown(){return recharge},
   begin,animate,advance,paint,release,pause(){stamp=performance.now()},skip(){if(running)end(true)},
   reset(){recharge=0;sweep.clear();if(running)end(false);display()}}
}
