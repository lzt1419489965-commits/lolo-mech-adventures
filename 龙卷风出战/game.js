const $=id=>document.getElementById(id),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),group=p=>{let o=new T.Group;p.add(o);return o},mesh=(p,g,m,x=0,y=0,z=0)=>{let o=new T.Mesh(g,m);p.add(o);o.position.set(x,y,z);return o},basic=color=>new T.MeshBasicMaterial({color}),metal=color=>new T.MeshStandardMaterial({color,roughness:.41,metalness:.28})
const hero=group(s),bones={},scale=.269,body=group(hero),pos=hero.position,bytes=t=>{if(Uint8Array.fromBase64)return Uint8Array.fromBase64(t)
 const str=atob(t),a=new Uint8Array(str.length);for(let i=0;i<a.length;i++)a[i]=str.charCodeAt(i);return a},suit=new T.MeshStandardMaterial({vertexColors:true,roughness:.38,metalness:.19});
body.scale.setScalar(scale);body.position.y=-asset[0]*scale
const linearRGB=Float32Array.from({length:256},(_,i)=>(i/255)**2.2)
for(const k in asset[1])bones[k]=new T.Group()
for(const [k,[p,parent,b64,idx]] of Object.entries(asset[1])){
 const o=bones[k];o.name=k;(bones[parent]||body).add(o);o.position.fromArray(p)
 if(parent)o.position.sub(V().fromArray(asset[1][parent][0]))
 const a=bytes(b64),h=new Int16Array(a.buffer),l=new Int8Array(a.buffer),g=new T.BufferGeometry(),n=a.length/4,
 xyz=new Float32Array(n),nor=new Int8Array(n),rgb=new Float32Array(n)
 for(let j=0,i=0;j<a.length;j+=12)for(let d=0;d<3;d++,i++){
 xyz[i]=h[j/2+d]/1800-p[d];nor[i]=l[j+6+d];rgb[i]=linearRGB[a[j+9+d]]}
 g.setAttribute('position',new T.BufferAttribute(xyz,3));g.setAttribute('normal',new T.BufferAttribute(nor,3,true))
 g.setAttribute('color',new T.BufferAttribute(rgb,3))
 const ids=new Uint32Array(bytes(idx).buffer)
 g.setIndex(new T.BufferAttribute(n/3<65535?new Uint16Array(ids):ids,1))
 const part=mesh(o,g,suit);part.matrixAutoUpdate=false
}
const clip=asset[2],duration=(clip.length-1)/clip.fps;
const tracks=Object.entries(clip.tracks).map(([name,data])=>[bones[name],new Float32Array(bytes(data).buffer)]);
const nextPosition=V(),nextScale=V(),nextRotation=new T.Quaternion();
function sampleTransform(seconds,weight=1){
 const sample=T.MathUtils.clamp(seconds*clip.fps,0,clip.length-1);
 const first=Math.floor(sample),last=Math.min(clip.length-1,first+1),mix=sample-first;
 for(const [joint,data] of tracks){
  const a=first*10,b=last*10,rest=(clip.length-1)*10;
  joint.position.fromArray(data,a).lerp(nextPosition.fromArray(data,b),mix);
  joint.quaternion.fromArray(data,a+3).slerp(nextRotation.fromArray(data,b+3),mix);
  joint.scale.fromArray(data,a+7).lerp(nextScale.fromArray(data,b+7),mix);
  if(weight<1){
   joint.position.lerp(nextPosition.fromArray(data,rest),1-weight);
   joint.quaternion.slerp(nextRotation.fromArray(data,rest+3),1-weight);
   joint.scale.lerp(nextScale.fromArray(data,rest+7),1-weight);
  }
 }
}
const rotorJoints=['右旋翼刀','左旋翼刀'].map(name=>bones[name]);
const rotorPosition=V(),rotorCenter=V(0,2.26,-2.28),rotorAxis=V(0,0,1),rotorSpin=new T.Quaternion();
const rotorSpace=new T.Matrix4(),rotorJointAxis=V(),rotorJointSpin=new T.Quaternion();
function spinRotor(time){
 const waist=bones['腰轴'];
 waist.updateWorldMatrix(true,false);
 rotorSpin.setFromAxisAngle(rotorAxis,time*17);
 for(const blade of rotorJoints){
  blade.parent.updateWorldMatrix(true,false);
  rotorSpace.copy(waist.matrixWorld).invert().multiply(blade.parent.matrixWorld);
  rotorPosition.copy(blade.position).applyMatrix4(rotorSpace).sub(rotorCenter)
   .applyQuaternion(rotorSpin).add(rotorCenter).applyMatrix4(rotorSpace.invert());
  rotorJointAxis.copy(rotorAxis).transformDirection(rotorSpace);
  blade.position.copy(rotorPosition);
  blade.quaternion.premultiply(rotorJointSpin.setFromAxisAngle(rotorJointAxis,time*17));
 }
}
s.add(new T.HemisphereLight(0xfff0ff,0xc4aecf,1.68))
for(let [color,p,x,y,z] of [[0xffd09a,3.4,-9,9,-8],[0xb9dfff,1.64,5,6,6]]){let l=new T.DirectionalLight(color,p);l.position.set(x,y,z);s.add(l)}
const cv=document.createElement('canvas');cv.width=cv.height=96;const ctx=cv.getContext('2d'),gr=ctx.createRadialGradient(48,48,2,48,48,48);gr.addColorStop(0,'#0d051ccf');gr.addColorStop(.57,'#12072276');gr.addColorStop(1,'#00000000');ctx.fillStyle=gr;ctx.fillRect(0,0,96,96)
const shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true,depthWrite:false})
function shadowAt(p,w){let x=mesh(p,new T.PlaneGeometry(w,w*.69),shade);x.rotation.x=-pi/2;return x}
shadowAt(hero,2.6)
let face=false,heading=0;let keys={},drag=false,fire=false,yaw=0,pitch=.104,mouse=new T.Vector2(0,0),combo=0,cd=0,elapsed=0,walk=0,hp=100,kills=0,state='play',hurt=0,tip=0,hit=0,weapon=0,started=false,buffer=false,audio
let form='robot',formTime=duration,foldElapsed=0;
let drones=[],effects=[],shots=[]
const cube=new T.BoxGeometry(),ball=new T.IcosahedronGeometry(1,.0),ring=new T.TorusGeometry(.46,.026,6,32),red=basic(0xff293e),hot=basic(0xffda75),dark=metal(0x24233b),gray=metal(0x79758d),light=basic(0x91ffff),orange=metal(0xd8421e)
const whirlwind=group(s);
const windMaterial=new T.MeshBasicMaterial({color:0xffb65a,side:T.DoubleSide,transparent:true,
 opacity:0,depthWrite:false,blending:T.AdditiveBlending});
for(let i=0;i<13;i++){
 const ribbon=mesh(whirlwind,new T.RingGeometry(.83,.99,32,1,0,Math.PI*1.63),windMaterial);
 ribbon.rotation.set(-Math.PI/2+i*.017,0,i*1.46);
 ribbon.position.y=i*.16;
 ribbon.scale.setScalar(.61+i*.154);
}
whirlwind.visible=false;

function changeForm(replay=false){
 if(state!=='play')return;
 if(replay||form==='flight'){
  form='unfolding';formTime=0;message('直升机 → 机甲');
 }else if(form==='robot'){
  form='folding';foldElapsed=0;message('机甲 → 直升机');
 }else{
  return;
 }
 started=true;
 face=false;
 drag=fire=buffer=false;
 cd=combo=0;
}
// All patrols share their fixed hull and lamp buffers. The moving rotors
// and the warning marker still animate separately on each aircraft.
function patrolTemplate(){
 const a=new T.Group()
 const box=(m,x,y,z,w,h,d)=>{let b=mesh(a,cube,m,x,y,z);b.scale.set(w,h,d);return b}
 mesh(a,ball,dark).scale.set(.65,.5,.47);box(gray,0,.15,0,.72,.28,.86);box(red,0,0,.46,.59,.13,.05);box(hot,0,0,.49,.24,.058,.05)
 const blades=[]
 for(let t of [-1,1]){
 let f=box(orange,t*.66,0,0,.72,.24,.47);f.rotation.z=t*.27
 let b=mesh(a,ring,dark,t*.98,.13);b.rotation.x=pi/2;b.scale.set(1,1,2.3)
 let v=box(gray,t*.98,.13,0,.83,.07,.1);blades.push(v)
 box(red,t*.66,-.15,.19,.1,.12,.3)
 }
 const mark=group(a)
 for(let t of [-1,1]){let m=mesh(mark,cube,red,t*.14,.95);m.rotation.z=t*.61;m.scale.set(.36,.075,.05)}
 function combine(parent,items){
   const geometries=items.map(part=>{
     part.updateMatrix()
     const g=part.geometry.index?part.geometry.toNonIndexed():part.geometry.clone()
     g.applyMatrix4(part.matrix)
     const colors=new Float32Array(g.attributes.position.count*3)
     for(let j=0;j<colors.length;j+=3)part.material.color.toArray(colors,j)
     g.setAttribute('color',new T.BufferAttribute(colors,3))
     parent.remove(part)
     return g
   })
   const material=items[0].material.clone()
   material.color.set(0xffffff);material.vertexColors=true
   const hull=mesh(parent,mergeGeometries(geometries),material)
   hull.matrixAutoUpdate=false
 }
 const fixed=a.children.filter(part=>part.isMesh&&!blades.includes(part))
 combine(a,fixed.filter(part=>part.material.isMeshStandardMaterial))
 combine(a,fixed.filter(part=>part.material.isMeshBasicMaterial))
 combine(mark,mark.children.slice())
 blades.forEach(part=>part.name='blade')
 mark.name='mark'
 return a
}
const patrol=patrolTemplate()
function drone(x,z,i){
 const root=group(s),a=patrol.clone();root.add(a)
 root.position.set(x,.068,z);shadowAt(root,2)
 const mark=a.getObjectByName('mark'),blades=a.children.filter(part=>part.name==='blade')
 drones.push({root,a,mark,blades,x,z,i,life:3,t:2.4+i*.4})
}
function sound(freq,end,dur,vol=.06){
 if(!audio)return;let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.type='triangle';o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(end,t+dur);g.gain.value=vol;g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g).connect(audio.destination);o.start();o.stop(t+dur)
}
function fx(o,life,fn){effects.push({o,life,time:0,fn})}
function sparks(p,n){for(let j=0;j<n;j++){let o=mesh(s,cube,j%2?hot:red);o.position.copy(p);let v=V(Math.random()-.5,Math.random()-.2,Math.random()-.5).multiplyScalar(7);fx(o,.32+Math.random()*.3,(f,dt)=>{o.position.addScaledVector(v,dt);v.y-=dt*12;o.scale.setScalar(.14*(1-f));o.rotation.x=f*10})}}
const crates=[[3.75,83,2.2],[-4,67,1.92],[-3.12,59,1.8],[4.2,51,1.54],[4,129,2],[-4,170,1.6],[2.9,185,1.8],[4.3,183,1.1],[-4.8,247,1.91]]
function allowed(x,z,pad=.79){
 if(z>303||z<4.8)return false
 if(z<16&&Math.hypot(x,z)<15.5)return Math.hypot(x,z)>4.75
 if(Math.abs(x)>(z<34?3.85:5.96)-pad)return false
 return !crates.some(([u,v,w])=>Math.abs(u-x)<w/2+pad&&Math.abs(v-z)<w/2+pad)
}
function ground(z){return z<17?.012:z<33?.116:.061}
function message(str){$('tip').textContent=str;tip=1.7}
function setLabel(id,value){
 const el=$(id),text=String(value);if(el.textContent!==text)el.textContent=text
}
function status(){
 setLabel('hp',hp);$('fill').style.width=hp+'%';$('fill').style.background=hp<=30?'#ff6645':'#66f7ee'
 setLabel('task',kills===6?'进入城门，靠近能源核心':'击落巡逻机')
 setLabel('count',kills===6?Math.max(0,Math.round(pos.z-7))+' m':kills+' / 6')
}
let ultimate
function overlay(q){
 ultimate?.pause(q==='pause')
 state=q;$('veil').style.display=q==='play'?'none':'grid';$('title').textContent=({pause:'已暂停',win:'能源核心已守住',lose:'机体受损'})[q]||''
 $('sub').textContent=q==='pause'?'按 P 或点击继续':'按 R 重新出击';keys={};fire=drag=buffer=false
}
const gait=createGait();let cruise=false
function reset(){gait.clear();ultimate?.reset();draw.idle=false;face=false;heading=0;for(let a of drones)s.remove(a.root);for(let e of effects.concat(shots))s.remove(e.o);drones=[];shots=[];effects=[];hp=100;started=false;pos.set(0,.061,105);yaw=0;pitch=.104;combo=cd=elapsed=walk=kills=hurt=hit=tip=weapon=0
 form='robot';formTime=duration;foldElapsed=0;whirlwind.visible=false;sampleTransform(duration);
 ;[[-1.45,94],[3.3,89],[-2,72],[2.5,61],[-1.9,47],[1.8,37]].forEach(([x,z],i)=>drone(x,z,i));overlay('play');status()}
function pointer(e){mouse.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);$('aim').style.left=e.clientX+'px';$('aim').style.top=e.clientY+'px'}
addEventListener('pointermove',e=>{if(drag){draw.idle=false;yaw-=e.movementX*.005;pitch=T.MathUtils.clamp(pitch+e.movementY*.004,-.4,.53)}else pointer(e)})
addEventListener('contextmenu',e=>e.preventDefault())
addEventListener('pointerdown',e=>{
 if(e.target.closest?.('button'))return;
 if(state==='pause'){overlay('play');return}if(state!=='play'||ultimate.active)return
 if(form==='folding'||form==='unfolding')return;
 if(e.button===2){drag=true;pointer({clientX:innerWidth/2,clientY:innerHeight/2})}
 if(e.button===0){if(!drag)pointer(e);fire=buffer=started=true;audio??=new AudioContext();audio.resume()}
})
addEventListener('pointerup',e=>{if(e.button===0)fire=false;if(e.button===2)drag=false})
addEventListener('keydown',e=>{if(e.repeat)return;let k=e.code;if(k==='KeyR'){reset();return}
 if(k==='KeyE'&&state==='play'){ultimate.begin();return}
 if(ultimate.active&&!['KeyP','Escape'].includes(k)){
   if(k==='Tab')e.preventDefault()
   if(k==='Space'&&state==='play'){e.preventDefault();ultimate.skip()}
   return
 }
 if(k==='Tab'&&document.activeElement!==$('replay')&&!e.shiftKey){e.preventDefault();changeForm();return}
 if(k==='KeyC'&&state==='play'){cruise=!cruise;draw.idle=false;message(cruise?'巡行模式':'战斗跑动');return}
 if(k==='KeyT'){changeForm(true);return}
 if(['KeyP','Escape'].includes(k)){if(state==='pause'||state==='play')overlay(state==='play'?'pause':'play');return}
 if(k==='KeyQ'&&state==='play'&&form!=='folding'&&form!=='unfolding'){face=!face;heading=yaw+(face?pi:0);draw.idle=false;return}
 if(state==='play'){keys[k]=true;if(/^Key[WASD]$/.test(k))started=true}})
addEventListener('keyup',e=>keys[e.code]=false)
$('replay').addEventListener('click',e=>{e.currentTarget.blur();if(!ultimate.active)changeForm(true)});
$('ultimate').addEventListener('click',e=>{e.currentTarget.blur();ultimate.begin()})
addEventListener('blur',()=>{if(started&&state==='play')overlay('pause')})
function resize(){draw.idle=false;c.aspect=innerWidth/innerHeight;c.fov=57;c.updateProjectionMatrix();r.setPixelRatio(Math.min(devicePixelRatio,1550/innerWidth));r.setSize(innerWidth,innerHeight);pointer({clientX:innerWidth/2,clientY:innerHeight/2})}
addEventListener('resize',resize);resize();reset()
const trails=['右','左'].map(k=>{
 let hand=bones[k+'旋翼刀'],tip=V(),attr=hand.children[0].geometry.attributes.position
 for(let i=0;i<attr.count;i++){let v=V().fromBufferAttribute(attr,i);if(v.lengthSq()>tip.lengthSq())tip.copy(v)}
 let g=new T.BufferGeometry(),buf=new T.BufferAttribute(new Float32Array(10*2*3),3),ix=[]
 for(let i=0;i<18;i+=2)ix.push(i,i+1,i+2,i+1,i+3,i+2)
 g.setIndex(ix);g.setAttribute('position',buf)
 let m=mesh(s,g,new T.MeshBasicMaterial({color:0x68ffff,transparent:true,opacity:.42,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));m.frustumCulled=false
 return dt=>{let t=k==='左'?1:0
 m.visible=cd>0&&(weapon===2||weapon===t)
 if(!m.visible){m.userData.age=0;return}
 m.material.color.set(weapon===2?0xffa731:0x60eeff)
 let end=hand.localToWorld(tip.clone()),base=hand.localToWorld(tip.clone().multiplyScalar(.2))
 buf.array.copyWithin(6,0,54);buf.setXYZ(0,...end);buf.setXYZ(1,...base)
 if(!m.userData.age||cd>.36)for(let i=1;i<10;i++)buf.array.copyWithin(i*6,0,6)
 m.userData.age=1;buf.needsUpdate=true
 }
})
const eyeSample=V(),moveDelta=V(),cameraTarget=V()
const dir=V(),right=V(),ray=new T.Raycaster(),arc=new T.RingGeometry(.85,1,30,1,-1.15,2.3),cyan=new T.MeshBasicMaterial({color:0x81fbff,side:T.DoubleSide}),golden=new T.MeshBasicMaterial({color:0xffc644,side:T.DoubleSide})
function strike(){
 buffer=false;weapon=combo++%3;cd=.39
 let strong=weapon===2; sound(strong?680:465,48,.26,.14)
 let start=pos.clone().add(V(0,1.46,0)),to=ray.ray.at(26,V()),best=1e5,lock
 for(let d of drones){
 let p=d.a.getWorldPosition(V()),v=p.clone().sub(start),proj=p.clone().project(c)
 if(v.length()>32||proj.z>1||proj.z<0||v.dot(dir)<-1.9)continue
 let dist=Math.hypot((proj.x-mouse.x)*c.aspect,proj.y-mouse.y)
 const score=dist+.009*v.length()-(v.length()<6?.22:0)
 if((dist<.5||v.length()<5.5)&&score<best){lock=d;best=score;to=p}}
 let o=group(s);o.position.copy(start);o.lookAt(to)
 let wave=mesh(o,arc,strong?golden:cyan);wave.rotation.x=1.13;wave.rotation.z=pi/2;o.rotateZ(strong?0:weapon?-.38:.38)
 let glow=mesh(o,arc,strong?golden:cyan);glow.rotation.copy(wave.rotation);glow.scale.setScalar(.79);glow.position.z=-.27
 shots.push({o,v:to.sub(start).normalize().multiplyScalar(38),life:.95,lock,strong})
}
const shotList=[
 [0,1.23,'右起落架收放轴',-.43,-2.36,-.48],
 [1.23,1.63,'腰轴',1.70,-4.2,-.34],
 [1.63,3.77,'腰轴',-.34,-3.07,.30],
 [3.77,4.70,'座舱翻转轴',.16,2.87,.60],
 [4.70,5.67,'左腕关节',1.11,1.51,.53],
 [5.67,7.28,'左腕关节',.23,-2.41,.88],
 [7.28,9.25,'座舱翻转轴',1.43,2.84,1.13],
 [9.25,13,'腰轴',4.85,5.05,1.94]
];
const shotTarget=V(),shotEye=V(),cameraLook=V();
function transformationCamera(target,distance){
 const [start,end,name,x,z,y]=shotList.find(([,cut])=>formTime<cut)||shotList.at(-1);
 const progress=(formTime-start)/(end-start);
 bones[name].getWorldPosition(shotTarget);
 if(name==='腰轴'&&formTime<9.25)shotTarget.y+=.48;
 if(name==='座舱翻转轴')shotTarget.y+=.29;
 if(formTime>9.25)shotTarget.lerp(pos.clone().add(V(0,1.55,0)),.67);
 shotEye.set(x,y-.22*progress,z).multiplyScalar(1+.07*progress)
  .applyAxisAngle(T.Object3D.DEFAULT_UP,hero.rotation.y).add(shotTarget);
 const blend=1-T.MathUtils.smoothstep(formTime,12.25,13);
 c.position.lerp(shotEye,blend);
 cameraLook.set(target.x,target.y+distance*Math.sin(.104),target.z).lerp(shotTarget,blend);
 c.lookAt(cameraLook);
}
function tick(dt){
 if(ultimate.advance(dt))return
 elapsed+=dt;cd=Math.max(0,cd-dt);if(!cd&&!fire&&!buffer&&elapsed-lastAttack>1)combo=0
 let morphing=form==='folding'||form==='unfolding';
 if(form==='unfolding'){
  formTime=Math.min(duration,formTime+dt);
  if(formTime===duration){form='robot';morphing=false;fire=buffer=false;}
 }else if(form==='folding'){
  foldElapsed+=dt;
  formTime=8.56*(1-T.MathUtils.smoothstep(foldElapsed,.32,2.05));
  if(foldElapsed>=2.05){form='flight';morphing=false;}
 }
 dir.set(-Math.sin(yaw),0,-Math.cos(yaw));right.set(-dir.z,0,dir.x)
 let x=(+!!keys.KeyD)-(+!!keys.KeyA),z=(+!!keys.KeyW)-(+!!keys.KeyS),moving=!morphing&&(x||z);
 const fast=keys.ShiftLeft||keys.ShiftRight;
 const speed=morphing?0:form==='flight'?(fast?17:11):(fast?10:cruise?1.6:6);
 const v=moveDelta.copy(dir).multiplyScalar(z).addScaledVector(right,x).normalize().multiplyScalar(speed*dt)
 if(allowed(pos.x+v.x,pos.z))pos.x+=v.x
 if(allowed(pos.x,pos.z+v.z))pos.z+=v.z
 if(moving||fire||buffer){heading=yaw;face=false}
 $('aim').style.visibility=face||form!=='robot'?'hidden':'visible'
 pos.y=ground(pos.z);hero.rotation.y=pi+heading
 
 let stride=0
 body.position.y=-asset[0]*scale
 sampleTransform(formTime,form==='folding'?T.MathUtils.smoothstep(foldElapsed,0,.32):1);
 stride=gait.update(dt,fast,cruise&&!fast);if(form==='flight')spinRotor(elapsed);
 setLabel('form-status',form==='robot'?(fast?'冲刺':cruise?'巡行':'机甲'):form==='flight'?'直升机':'变形中');
 const wind=T.MathUtils.smoothstep(formTime,9.97,10.69)*(1-T.MathUtils.smoothstep(formTime,11.89,12.78));
 const flash=T.MathUtils.smoothstep(formTime,8.76,9.23)*(1-T.MathUtils.smoothstep(formTime,9.29,9.89));
 $('transform-flash').style.opacity=form==='unfolding'?.52*flash:0;
 whirlwind.visible=form==='unfolding'&&wind>0;
 if(whirlwind.visible){
  whirlwind.position.copy(pos);
  whirlwind.rotation.y=formTime*10;
  whirlwind.scale.setScalar(.7+.45*wind);
  windMaterial.opacity=.37*wind;
 }
 const distance=pos.z<37?6.1:7.25
 const offset=face?0:pos.z<37?.84:1.35
 const target=cameraTarget.copy(pos).addScaledVector(right,offset);target.y+=1.85
 c.position.copy(target).addScaledVector(dir,-distance*Math.cos(pitch));c.position.y+=distance*(Math.sin(.104)-Math.sin(pitch));c.position.y=Math.max(1.12,c.position.y)
 if(pos.z<41||Math.abs(pos.x)>3||Math.abs(dir.x)>.35){
 for(let i=1;i<=18;i++){let p=eyeSample.lerpVectors(pos,c.position,i/18);if(!allowed(p.x,p.z,.12)&&i>5){c.position.lerpVectors(pos,c.position,(i-1)/18);c.position.y=Math.max(1.86,c.position.y);break}}}
 if(form==='unfolding')transformationCamera(target,distance);
 else c.lookAt(target.x,target.y+distance*Math.sin(.104),target.z);
 c.updateMatrixWorld()
 ray.setFromCamera(mouse,c)
 if(form==='robot'&&(fire||buffer)&&!cd){strike();lastAttack=elapsed}
 let a=cd?Math.sin(pi*(1-cd/.39)):0
 if(form==='robot'){
 bones['腰轴'].rotateY(-stride*.07+(weapon===2?0:weapon?1:-1)*a*.31)
 for(let t of [-1,1]){
 let k=t>0?'左':'右',swing=weapon===2||t===(weapon?1:-1)?a:0
 
 
 bones[k+'肩关节'].rotateX(stride*t*(cruise&&!fast?.155:.265)*(1-swing)-.81*swing)
 bones[k+'肘关节'].rotateX(-.21*swing)
 bones[k+'腕关节'].rotateY(-t*swing*1.95)
 bones[k+'腕关节'].rotateZ(-t*swing*.52)
 bones[k+'风扇转轴'].rotateX(elapsed*t*7)
 }
 }
 ultimate.release()
 trails.forEach(t=>t(dt))
 if(tick.combo!==combo){
   tick.combo=combo
   for(let i=0;i<3;i++)$('mode').children[i].style.background=i<=(combo-1)%3?'#ffb147':'#686577'
 }
 for(let d of drones){
 let {root,a,blades}=d,dist=root.position.distanceTo(pos)
 if(started&&!morphing&&pos.z<root.position.z+7&&root.position.z>24)root.position.z=Math.max(24,root.position.z-dt*4.6)
 root.position.x=d.x+.62*Math.sin(elapsed*1.5+d.i);a.position.y=1.8+.27*Math.sin(elapsed*2+d.i)
 a.rotation.y=Math.atan2(pos.x-root.position.x,pos.z-root.position.z);a.rotation.z=.08*Math.sin(elapsed*3);blades.forEach(q=>q.rotation.y=elapsed*24)
 d.mark.visible=dist<35;d.mark.scale.setScalar(d.t<.65?1.55:1)
 if(started&&!morphing&&dist<19&&(d.t-=dt)<=0){
 d.t=3.7;let p=a.getWorldPosition(V()),o=mesh(s,ball,red);o.position.copy(p);o.scale.setScalar(.215);mesh(o,ball,hot).scale.set(.82,.82,1.26)
 shots.push({o,v:pos.clone().add(V(0,1.3,0)).sub(p).normalize().multiplyScalar(8),bad:true,life:3});sound(230,75,.12)
 }}
 for(let j=shots.length-1;j>=0;j--){
 let q=shots[j],p=q.o.position;q.life-=dt
 if(q.lock&&q.lock.life>0)q.v.copy(q.lock.a.getWorldPosition(V())).sub(p).normalize().multiplyScalar(38)
 p.addScaledVector(q.v,dt)
 if(q.bad){
 if(!morphing&&p.distanceTo(pos.clone().add(V(0,1.3,0)))<.93){q.life=0;hp=Math.max(0,hp-10);hurt=.45;status();sound(128,26,.29,.22);if(!hp)overlay('lose')}
 }else{
 q.o.scale.setScalar((q.strong?1.55:1.1)*Math.min(1,q.life*5))
 for(let d of drones){
 let dp=d.a.getWorldPosition(V())
 if(dp.distanceTo(p)>(q.strong?1.85:1.35))continue
 q.life=0;hit=.21;d.life-=q.strong?2:1;sparks(dp,d.life<=0?24:8);sound(105,28,.23,.2)
 if(d.life<=0){s.remove(d.root);drones.splice(drones.indexOf(d),1);kills++;status();message(kills===6?'航道已清空　·　前往能源核心':'击落巡逻机　 '+kills+' / 6')}
 break}}
 if(q.life<=0){s.remove(q.o);shots.splice(j,1)}
 }
 for(let j=effects.length-1;j>=0;j--){let e=effects[j];e.time+=dt;e.fn(e.time/e.life,dt);if(e.time>=e.life){s.remove(e.o);effects.splice(j,1)}}
 if(kills===6){status();if(!morphing&&Math.hypot(pos.x,pos.z)<8.3&&hp)overlay('win')}
 $('hurt').style.opacity=Math.max(0,hurt-=dt);$('tip').style.opacity=Math.min(1,Math.max(0,(tip-=dt)*3));$('aim').classList.toggle('hit',(hit-=dt)>0)
}
let lastAttack=-1,prev=performance.now()
function draw(t){
 if(DEBUG&&window.freeze){requestAnimationFrame(draw);return}
 let delta=Math.max(0,Math.min(.2,(t-prev)/1000));prev=t
 if(state==='play'){
 if(ultimate.active){if(ultimate.animate()){requestAnimationFrame(draw);return}delta=0}
 if(!started&&!drag&&draw.idle){requestAnimationFrame(draw);return}do{tick(Math.min(.025,delta));delta-=.025}while(delta>0&&state==='play')
 if(started||!draw.idle||drag||draw.size!==innerWidth+innerHeight){drawWorld(c);draw.idle=true;draw.size=innerWidth+innerHeight}}
 requestAnimationFrame(draw)
}
ultimate=makeUltimate()
// Compile the attack variants before the first strike.
const warmup=new T.Group()
for(const material of [cyan,red,gray])mesh(warmup,arc,material)
r.compile(warmup,c,s)
if(DEBUG)window.snap=()=>{if(ultimate.active){ultimate.paint(ultimate.frame);return}drawWorld(c)}
if(DEBUG)window.steps=n=>{for(let i=0;i<n&&state==="play";i++)tick(1/60)};if(DEBUG)window.inspectGame=()=>({feet:gait.read(),pos:pos.toArray(),hp,kills,combo,yaw,state,form,formTime,skill:ultimate.active,frame:ultimate.frame,cooldown:ultimate.cooldown,draws:r.info.render.calls,tris:r.info.render.triangles,drones:drones.map(d=>d.a.getWorldPosition(V()).project(c).toArray())})
draw(performance.now());$('load').remove()

