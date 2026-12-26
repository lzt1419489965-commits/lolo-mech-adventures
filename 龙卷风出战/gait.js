// Feet use world coordinates. The planar IK proxy keeps the original knee hinge rigid.
function createGait(){
 const ik=new TwoBoneIK(),axis=V(-1,0,0),pole=V(0,0,3),target=V(),up=V(0,1,0)
 const feet=['左','右'].map((k,i)=>{
   const hip=bones[k+'髋关节'],knee=bones[k+'膝关节'],ski=bones[k+'滑橇转轴']
   const a=new T.Bone(),b=new T.Bone(),c=new T.Bone()
   a.add(b);b.add(c)
   const lengths=[knee,ski].map(n=>Math.hypot(n.position.y,n.position.z)*scale)
   b.position.y=-lengths[0];c.position.y=-lengths[1]
   const rest=[knee,ski].map(n=>Math.atan2(n.position.z,-n.position.y))
   return {hip,knee,ski,a,b,c,rest,side:i?-1:1,point:V(),home:V(),start:V(),end:V(),lift:0,locked:true}
 })
 let phase=0,active=false,valid=false,settle=1,weight=0,arm=0,lastYaw=0,travel=V(),height=0,sideShift=0
 const previous=V(),local=V(),delta=V()
 function clear(){valid=active=false;weight=arm=height=sideShift=0;settle=1;body.position.x=0}
 function floorAt(z){return z>=33?.008:ground(z)}
 function update(dt,fast,slow){
   if(form!=='robot'||ultimate.cooldown>7.61){clear();return 0}
   const rot=hero.rotation.y,turn=Math.abs(Math.atan2(Math.sin(rot-lastYaw),Math.cos(rot-lastYaw)))
   lastYaw=rot
   delta.subVectors(pos,previous);delta.y=0;previous.copy(pos)
   if(!valid||turn>1.1){delta.set(0,0,0);active=false;settle=1;valid=true}
   let distance=delta.length(),go=distance>1e-6
   const step=fast?2:slow?.72:1.5,D=fast?.22:slow?.57:.29
   if(go){
     delta.normalize()
     if(!active||travel.dot(delta)<.1){
       phase=D/2+(delta.dot(dir)<-.25?.16/step/2:0)+(delta.dot(right)>0?.5:0)
       for(let f of feet)f.locked=true
     }
     travel.copy(delta)
     phase=(phase+distance/(2*step))%1
     settle=0
   }else{
     if(active){const first=feet[0].lift>=feet[1].lift?0:1;feet.forEach((f,i)=>{f.start.copy(f.point);f.initial=f.lift;f.delay=i===first||!f.locked?0:.105})}
     settle=Math.min(1,settle+dt/.235)
   }
   active=go
   weight=T.MathUtils.damp(weight,go?1:0,go?18:17,dt)
   const w=phase*2*pi
   arm=T.MathUtils.damp(arm,go?Math.cos(w-pi*D)*travel.dot(dir):0,22,dt)
   const bob=Math.cos(2*(w-pi*D))
   height=T.MathUtils.damp(height,(-.115+(slow?.019:.044)*(slow?bob:-bob))*weight,32,dt)
   sideShift=T.MathUtils.damp(sideShift,Math.cos(w-pi*D)*weight*(slow?.045:.019),24,dt)
   body.position.x=sideShift
   body.position.y=-asset[0]*scale+height+floorAt(pos.z)-pos.y
   for(const [i,f] of feet.entries()){
     const p=(phase+.5*i)%1
     f.home.set(.335*f.side,0,.15*(1-weight)).applyAxisAngle(up,rot).add(pos)
     if(!go&&settle===1){f.point.copy(f.home);f.lift=0;f.locked=true}
     else if(!go){
       const u=T.MathUtils.clamp((settle*.235-f.delay)/.13,0,1)
       f.point.lerpVectors(f.start,f.home,u*u*(3-2*u))
       f.lift=f.initial*(1-u)+.054*Math.sin(pi*u)
       f.locked=u===0||u===1
     }else if(p<D){
       if(!f.locked)f.point.copy(f.end)
       f.locked=true;f.lift=0
     }else{
       if(f.locked){f.start.copy(f.point);f.begin=p;f.locked=false}
       if(p<f.begin)f.begin=D
       const u=T.MathUtils.clamp((p-f.begin)/(1-f.begin),0,1)
       f.end.copy(f.home).addScaledVector(travel,step*(2*(1-p)+D))
       f.point.lerpVectors(f.start,f.end,u*u*(3-2*u))
       f.lift=(fast?.205:slow?.095:.155)*Math.sin(pi*u)**2
     }
     local.subVectors(f.point,pos).applyAxisAngle(up,-rot)
     const dx=local.x-.335*f.side,dz=local.z,span=Math.hypot(dx,dz)
     if(span>.47){
       local.x=.335*f.side+dx*.47/span;local.z*=.47/span
       f.point.copy(local).applyAxisAngle(up,rot).add(pos)
     }
     f.x=local.x-sideShift-.18642*f.side;f.z=local.z
     f.y=1.2606+height-f.lift+floorAt(pos.z)-floorAt(f.point.z)
   }
   // Both legs share a hip height. Keep a little slack at full extension.
   let drop=0
   for(const f of feet){
     drop=Math.max(drop,f.y-Math.sqrt(Math.max(.1,1.277**2-f.x*f.x-f.z*f.z)))
     // Limit forward shin sweep to keep the trailing fan housing above ground.
     if(f.z>.19){
       const limit=.827+Math.sqrt(Math.max(0,.418**2-(f.z-.19)**2))
       drop=Math.max(drop,f.y-Math.sqrt(limit**2+.14882**2-f.x**2))
     }
   }
   body.position.y-=drop
   for(const f of feet){
     const {a,b,c,hip,knee,ski,rest}=f
     const dy=f.y-drop,offset=.14882*f.side
     const down=Math.sqrt(Math.max(.01,dy*dy+f.x*f.x-offset*offset))
     const roll=Math.atan2(f.x,dy)-Math.atan2(offset,down)
     a.quaternion.identity();b.quaternion.identity()
     target.set(0,-down,f.z)
     const result=ik.solve({rootBone:a,middleBone:b,endBone:c,target,poleTarget:pole,hingeAxis:axis,preserveEndRotation:false})
     const thigh=2*Math.atan2(a.quaternion.x,a.quaternion.w)+rest[0]
     const shin=thigh+2*Math.atan2(b.quaternion.x,b.quaternion.w)-rest[0]+rest[1]
     hip.rotation.set(thigh,0,roll,'ZXY')
     knee.rotation.set(shin-thigh,0,0)
     ski.quaternion.copy(hip.quaternion).multiply(knee.quaternion).invert()
     f.err=result.error;f.shin=shin
   }
   bones['腰轴'].rotateX(weight*(fast?.135:slow?.025:.078))
   bones['腰轴'].rotateZ(-sideShift*.72)
   bones['颈部旋转'].rotateX(-weight*(fast?.09:slow?.018:.05))
   return arm
 }
 return {update,clear,read:()=>feet.map(f=>[f.locked,f.err,f.shin,f.point.x,f.point.z,f.lift])}
}

