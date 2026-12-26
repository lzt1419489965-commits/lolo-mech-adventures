import * as T from 'three';
import {rest,makeModel} from './roster.js';

const {sin,cos,hypot,abs,min,max,atan2,PI}=Math, V=T.Vector3;
const clamp=T.MathUtils.clamp, ease=(a,b,s,dt)=>a+(b-a)*(1-Math.exp(-s*dt));
const angle=(a,b)=>atan2(sin(a-b),cos(a-b));
const yawAt=(p,t)=>atan2(p.x-t.x,p.z-t.z);
const forward=y=>new V(-sin(y),0,-cos(y)),up=(p,h=2.1)=>new V(p.x,p.y+h,p.z);
const dist=(p,t)=>hypot(p.x-t.x,p.z-t.z);
const waveSizes=[6,9,12], ice=0x68daff,gold=0xffbc43;
export class Battle{
 constructor(scene,camera,field,fx,sound,notice,finish){
  Object.assign(this,{scene,camera,field,fx,sound,notice,finish});
  this.all=[];this.foes=[];this.tracers=[];this.fxGroup=new T.Group();
  scene.add(this.fxGroup);
  this.ray=new T.CylinderGeometry(.056,.024,1,6).rotateX(PI/2);
  this.laser=new T.MeshBasicMaterial({color:0x8ceaff,transparent:true,blending:T.AdditiveBlending});
  this.red=new T.MeshBasicMaterial({color:0xff8454,transparent:true,blending:T.AdditiveBlending})
 }
 clear(){
  this.fx.clear();this.all.forEach(m=>m.root.visible=false);this.fxGroup.clear();this.tracers=[];
  this.sound.engine('off',0);this.foes=[];this.target=null;
 }
 start(model,spec){
  this.clear();
  Object.assign(this,{model,spec,root:model.root,id:spec.id,pose:rest(),pos:new V(),vel:new V(),
   hp:spec.def*3.5,energy:100,elapsed:0,kills:0,round:0,transition:0,chain:0,chainTime:0,best:0,
   yaw:0,view:0,pitch:.204,zoom:1,scroll:0,orbit:0,shake:0,lock:false,
   dash:0,dashCD:0,jetSpeed:0,alt:false,altitude:1.6,bank:0,
   lastSwing:-10,vy:0,attack:null,queue:0,fireCD:0,special:null,skillCD:0,
   invuln:0,hit:0,lastHit:-2,combo:0,stepTime:0,done:false,flash:0,flashY:0});
  this.maxHP=this.hp;this.root.visible=true;
  this.root.scale.setScalar(1);this.root.position.set(0,0,0);this.root.rotation.set(0,0,0,'YXZ');this.model.pose(this.pose);
  this.camera.fov=52;this.camera.updateProjectionMatrix();this.spawn();this.cam(1)
 }
 spawn(){
  const player=this.pos;
  this.round++;this.transition=0;this.hp=min(this.maxHP,this.hp+this.maxHP*.28);
  if(this.round===1)this.skillCD=0;this.energy=100;
  const count=waveSizes[this.round-1], ncol=Math.ceil(count/2);
  const base=player.length()>94?yawAt(player,new V()):this.view;
  for(let i=0;i<count;i++){
   const kind=this.round===3&&i===2?6:this.round>1&&i%4===1?8:7;
   let model=this.all.find(m=>m.kind===kind&&!m.root.visible);
   if(!model){
    model=makeModel(kind);model.kind=kind;this.scene.add(model.root);this.all.push(model)
   }
   model.root.visible=true;
   const big=kind===6,scale=big?1.23:.87;
   const pos=player.clone().addScaledVector(forward(base),this.round===1?25+Math.floor(i/ncol)*8:24+Math.floor(i/ncol)*16+(i%3)*2.3);
   pos.addScaledVector(forward(base-PI/2),((i%ncol)-(ncol-1)/2)*(this.round===1?6:8.2)+(i>=ncol?2:0));pos.y=0;
   this.collide(pos,1.52);model.root.position.copy(pos);model.root.scale.setScalar(scale);
   const hp=big?425:kind===8?178:76+this.round*14;
   const f={model,pos,scale,hp,maxHP:hp,big,phase:i,spin:0,yaw:yawAt(pos,this.pos),cd:1.25+i*.27,
     stun:0,hurt:0,knock:new V(),ram:0,k:i,attack:0,aim:0,dying:0,hit:false,p:rest(),side:i%2?1:-1};
   if(!model.armor){
    model.armor=new Set();
    model.root.traverse(m=>{
     if(!m.material)return;
     if(m.material.isMeshBasicMaterial)m.material=m.material.clone();
     model.armor.add(m.material)
    })
   }
   for(let mat of model.armor){mat.opacity=1;mat.transparent=false;mat.depthWrite=true}
   this.foes.push(f);model.root.rotation.set(0,f.yaw,0);model.pose(f.p)
  }
  this.notice('第 '+this.round+' 波　·　'+(this.round===3?'金铁兽参战':'铁兽来袭'),1.75,true)
 }
 collide(pos,r){
  const d=hypot(pos.x,pos.z);if(d>155){pos.x*=155/d;pos.z*=155/d}
  for(const a of this.field.rocks){
   const dx=pos.x-a.x,dz=pos.z-a.z,rad=a.r+r;
   if(abs(dx)>rad||abs(dz)>rad||pos.y>a.r*.99)continue;
   let l=hypot(dx,dz);
   if(l<rad){pos.x=a.x+(l?dx/l:1)*rad;pos.z=a.z+(l?dz/l:0)*rad}
  }
 }
 nearest(limit=Infinity,view=null,cone=PI){
  let n=null,score=Infinity;
  for(const f of this.foes){
   if(f.hp<=0)continue;
   const d=dist(f.pos,this.pos),a=view===null?0:abs(angle(yawAt(this.pos,f.pos),view));
   const value=d*(1+a*.48);
   if(d<=limit&&a<=cone&&value<score){score=value;n=f}
  }
  return n
 }
 get vehicle(){return this.alt&&this.pose.morph>.94}
 get flight(){return this.vehicle&&this.id===1}
 look(dx,dy){
  this.lock=false;this.target=null;this.view-=dx*.0054;
  this.pitch=clamp(this.pitch+dy*.0035,-.048,1.14);this.orbit=1.23;
 }
 press(code){
  if(this.done)return;
  if(code==='KeyC'){
   this.lock=!this.lock;this.target=this.lock?this.nearest():null;
   this.notice(this.lock?'已锁定最近目标':'已解除锁定',1);return
  }
  if(code==='Tab'){
   if(!this.spec.form){this.notice('当前角色仅有机甲形态',1.3);return}
   if(this.special)return;
   this.alt=!this.alt;this.attack=null;this.queue=0;this.dash=0;this.lock=false;this.target=null;
   if(this.alt){this.jetSpeed=18;this.altitude=max(this.pos.y,1.7);this.yaw=this.view}
   this.sound.play('morph');this.notice(this.alt?this.spec.form+'形态':'机甲形态',1.15);return
  }
  if(this.alt||this.pose.morph>0)return;
  if(code==='KeyQ'&&!this.special){
   if(this.skillCD>0){this.notice('绝招冷却中',.75);return}
   const heavy=this.id===2||this.id===5;
   const t=this.nearest(25);if(t)this.yaw=yawAt(this.pos,t.pos);
   this.special={t:0,duration:heavy?1.29:1.04,heavy,hit:false,start:this.pos.y,
     speed:t?clamp((dist(t.pos,this.pos)-2.2)*2,0,heavy?18:28):8};
   this.queue=0;this.dash=0;this.attack=null;this.vy=0;this.skillCD=6.5;this.invuln=1.29;
   this.sound.play('charge');this.notice(this.spec.skill,1.24,true)
  }
  if(this.special)return;
  if(code==='Space'&&this.pos.y<.06&&this.vy<=0){this.vy=12.4;this.sound.play('jump');this.fx.dust(this.pos,1)}
  if(code==='KeyJ'||code==='Mouse0')this.queue=.25;
  if((code==='ShiftLeft'||code==='ShiftRight')&&this.dashCD<=0&&this.energy>=17){
   this.dash=.2;this.dashCD=.59;this.energy-=17;this.invuln=.28;
   this.sound.play('dash');this.fx.dust(this.pos,1.28)
  }
 }
 hitEnemy(f,amount,impulse,origin=this.pos){
  if(f.hp<=0)return;
  const dir=forward(yawAt(origin,f.pos));
  f.hp-=amount;f.stun=.2+(impulse>10?.23:0);f.hurt=.19;f.attack=0;f.knock.copy(dir).multiplyScalar(impulse);
  this.chain++;this.chainTime=2.1;this.best=max(this.chain,this.best);
  this.fx.sparks(up(f.pos,1.92),this.id===1?ice:gold,impulse>10?14:6);
  if(f.hp<=0){
   this.kills++;f.dying=.36;f.knock.copy(dir).multiplyScalar(12);
   this.fx.blast(up(f.pos,1.79),0xff943a,1);this.shake=max(this.shake,.133);
   if(this.elapsed-this.lastHit>.082){this.sound.play('boom');this.lastHit=this.elapsed}
  }else if(this.elapsed-this.lastHit>.088){this.sound.play('hit');this.lastHit=this.elapsed}
 }
 damage(value,source){
  if(this.invuln>0||this.done)return;
  const blocked=this.pose.block>.35&&this.energy>4;
  if(blocked){
   this.energy=max(0,this.energy-5);
   this.sound.play('guard');this.fx.sparks(up(this.pos),ice,9);
   this.invuln=.25;this.shake=.062;return
  }
  this.hp=max(0,this.hp-value);this.invuln=.58;this.hit=.27;this.shake=.16;
  this.fx.sparks(up(this.pos,this.flight?1:2),0xff6a33,12);this.sound.play('hurt');
  this.vel.addScaledVector(forward(yawAt(source,this.pos)),6);
  if(!this.hp){this.done=true;this.fx.blast(up(this.pos),0xff6633,1.62);this.finish(false)}
 }
 closeCombat(dt,held){
  const p=this.pose,slow=this.id===2||this.id===5;
  p.attack=p.skill=0;
  if(this.special){
   const a=this.special;
   a.t+=dt;const q=min(a.t/a.duration,1);p.skill=q;
   if(q<.5){
    this.pos.y=a.start*(1-q*2)+sin(2*PI*q)*(a.heavy?4.36:1.8);
    this.pos.addScaledVector(forward(this.yaw),a.speed*dt)
   }else if(!a.hit){
    a.hit=true;this.pos.y=0;this.shake=.44;
    this.sound.play(a.heavy?'quake':'boom');
    const r=a.heavy?12.3:10.7,c=a.heavy?gold:this.spec.tint;
    if(a.heavy)this.fx.quake(this.pos,c,r);
    else if(this.id===1)this.fx.freeze(this.pos,this.yaw,r);
    else {
     for(let i=0;i<12;i++){
      const p=this.pos.clone().addScaledVector(forward(i*PI/6),r*.66);
      this.fx.dust(p,1.35);this.fx.sparks(up(p,.68),c,4)
     }
    }
    if(!a.heavy)for(const s of [-1,1])this.fx.slash(up(this.pos,2+s*.57),this.yaw+s*PI/2,c,9,s);
    for(const f of this.foes)if(f.hp>0&&dist(this.pos,f.pos)<r+1)this.hitEnemy(f,this.spec.atk*(1.7-.62*dist(this.pos,f.pos)/(r+1)),22)
   }
   if(!a.heavy&&q>=.26&&!a.flourish){
    a.flourish=true;this.fx.slash(up(this.pos,2.93),this.yaw,this.spec.tint,5,1)
   }
   if(!a.heavy&&q>.64&&!a.turn){a.turn=true;this.fx.slash(up(this.pos,1.94),this.yaw,this.spec.tint,6.83,-1)}
   if(q===1)this.special=null;
   return
  }
  if(this.alt||p.morph>.001)return;
  if((held||this.queue>0)&&!this.attack&&p.block<.5){
   this.queue=0;
   this.combo=this.elapsed-(this.lastSwing??-9)>.86?0:(this.combo+1)%3;
   this.lastSwing=this.elapsed;
   this.attack={t:0,duration:(slow?.49:.365)+(this.combo===2?.11:0),hit:false};
   const f=this.nearest(8.6);if(f)this.yaw=yawAt(this.pos,f.pos);
   this.sound.play('slash')
  }
  if(!this.attack)return;
  const a=this.attack;a.t+=dt;p.attack=min(1,a.t/a.duration);p.combo=this.combo;
  if(p.attack<.39)this.pos.addScaledVector(forward(this.yaw),dt*6.6);
  if(p.attack>=.42&&!a.hit){
   a.hit=true;
   const strong=this.combo===2,r=slow?6.44:5.69;
   this.fx.slash(up(this.pos),this.yaw,this.spec.tint,r*.94,this.combo===1?-1:1);
   for(const f of this.foes){
    const d=dist(f.pos,this.pos);
    if(d>r||f.hp<=0||this.pos.y>4)continue;
    if(d<2.7||strong||abs(angle(yawAt(this.pos,f.pos),this.yaw))<1.53){
     this.hitEnemy(f,this.spec.atk*(strong?.68:slow?.53:.452),strong?13:3.9);
     this.shake=strong?.217:.104
    }
   }
  }
  if(p.attack>=1)this.attack=null
 }
 trace(a,b,hostile){
  const m=new T.Mesh(this.ray,hostile?this.red:this.laser);
  m.position.copy(a).lerp(b,.5);m.scale.z=a.distanceTo(b);m.lookAt(b);
  this.tracers.push({m,t:.092});this.fxGroup.add(m)
 }
 fire(){
  const jet=this.flight,aim=jet?this.yaw:this.view;
  const f=this.target?.hp>0?this.target:this.nearest(115,aim,jet?1.3:1.1);
  const h=jet?1.1:2.72;
  const end=f?up(f.pos,1.99):up(this.pos,h).addScaledVector(forward(aim),110);
  if(!jet)this.yaw=f?yawAt(this.pos,f.pos):aim;
  const muzzle=up(this.pos,h).addScaledVector(forward(this.yaw),1.65);
  for(let s of jet?[-1,1]:[1]){
   const start=muzzle.clone().addScaledVector(forward(this.yaw-PI/2),s*(jet?1.96:1.15));
   this.trace(start,end,false);this.fx.sparks(start,ice,2)
  }
  this.energy=max(0,this.energy-(jet?3.15:5));this.fireCD=jet?.122:.212;
  this.sound.play('fire');
  if(f)this.hitEnemy(f,jet?21:22,2.4)
 }

 update(dt,keys){
  if(this.done)return;
  this.elapsed+=dt;
  for(const k of ['invuln','hit','dash','dashCD','fireCD','queue','chainTime','skillCD','orbit','stepTime'])this[k]=max(0,this[k]-dt);
  if(!this.chainTime)this.chain=0;
  this.shake*=Math.exp(-8*dt);
  const p=this.pose,down=k=>keys.has(k),dx=+down('KeyD')-down('KeyA'),dz=+down('KeyW')-down('KeyS'),
    moving=dx!==0||dz!==0,turn=+down('ArrowLeft')-down('ArrowRight'),sprint=(down('ShiftLeft')||down('ShiftRight'))&&this.energy>1;
  if(turn)this.look(-turn*dt*382,0);
  this.pitch=clamp(this.pitch+(down('ArrowDown')-down('ArrowUp'))*dt,-.048,1.14);
  if(this.lock&&!(this.target?.hp>0))this.target=this.nearest();
  if(this.target&&!this.flight)this.view+=angle(yawAt(this.pos,this.target.pos),this.view)*(1-Math.exp(-7*dt));
  const old=p.morph;
  p.morph=clamp(p.morph+(this.alt?1:-1)*dt/(this.id===1?1.23:.92),0,1);
  const morphing=p.morph>0&&p.morph<1;
  const held=down('Mouse0')||down('KeyJ'),shoot=down('KeyE')||(this.flight&&held);
  const guard=(down('Mouse2')||down('KeyF')||down('KeyK'))&&!this.alt&&!morphing&&!this.special&&!this.attack&&this.energy>1;
  const boosting=sprint&&((moving&&!guard)||this.flight);
  p.block=ease(p.block,guard?1:0,16,dt);
  p.boost=ease(p.boost,boosting?1:0,8,dt);
  this.energy=clamp(this.energy+dt*(boosting?-13:guard?-2:16),0,100);
  let desired=new V(),bank=0;
  if(this.flight){
   this.jetSpeed=ease(this.jetSpeed,boosting?55:dz===1?38:dz===-1?3:21,3.3,dt);
   this.yaw-=dx*dt*(boosting?1.66:2.07);
   if(this.target&&dx===0)this.yaw+=angle(yawAt(this.pos,this.target.pos),this.yaw)*(1-Math.exp(-2.9*dt));
   if(this.orbit<=0)this.view+=angle(this.yaw,this.view)*(1-Math.exp(-6*dt));
   bank=-dx*.87;
   this.altitude=clamp(this.altitude+(+down('Space')-Number(down('KeyX')))*dt*17,.6,55);
   const heightBefore=this.pos.y;
   this.pos.y=ease(this.pos.y,this.altitude,6,dt);this.vy=(this.pos.y-heightBefore)/dt;
   desired=forward(this.yaw).multiplyScalar(this.jetSpeed)
  }else{
   let facing=this.view-atan2(dx,dz);
   if(!moving)facing=this.view;
   if(this.vehicle){
    this.yaw-=dx*dt*(this.id===2?2.05:2.48)*(dz<0?-1:1);
    if(!this.target&&this.orbit<=0)this.view+=angle(this.yaw,this.view)*(1-Math.exp(-5*dt));
    bank=-dx;
   }else if(!this.attack&&!this.special&&(moving||this.dash||this.target)){
    let goal=this.target&&!this.vehicle?this.view:facing;
    const a=angle(goal,this.yaw);
    this.yaw+=a*(1-Math.exp(-(this.vehicle?5:17)*dt));bank=clamp(a,-1,1)
   }
   
   const speed=this.vehicle?(this.id===2?17:25):6.95+(this.spec.spd-64)*.091;
   const s=this.dash?30:(moving?speed*(boosting?1.72:1)*(guard?.47:this.attack?.31:1):0);
   desired=forward(this.vehicle?this.yaw:facing).multiplyScalar((this.vehicle?(dz<0?-.61:dz):1)*s*(morphing?.26:this.special?0:1));
   if(this.id===1&&this.alt&&p.morph>.56){this.pos.y=ease(this.pos.y,this.altitude,3,dt);this.vy=0}
   else if(!this.special){
    this.vy-=dt*31;
    if(this.id===1&&old===1)this.vy=0;
    this.pos.y+=this.vy*dt;
    if(this.pos.y<0){
     if(this.vy< -8)this.fx.dust(this.pos,1.5);
     this.pos.y=0;this.vy=0
    }
   }
  }
  this.vel.lerp(desired,1-Math.exp(-(this.flight?8:this.vehicle?6:16)*dt));
  this.pos.addScaledVector(this.vel,dt);
  const speed=this.vel.length();
  if(hypot(this.pos.x,this.pos.z)>154&&this.flight){
   this.view=this.yaw=yawAt(this.pos,new V());this.vel.set(0,0,0);this.lock=false;this.target=null;
   this.notice('已到战场边缘，自动返航',1.5)
  }
  this.closeCombat(dt,held&&!guard);
  if(this.flight)p.air=1;
  else p.air=clamp(this.pos.y,0,1);
  p.aim=ease(p.aim,shoot&&!this.alt&&!this.special&&!guard?1:0,14,dt);
  if(shoot&&(this.flight||(!this.alt&&!this.attack&&!this.special&&!guard&&!morphing))&&this.fireCD<=0&&this.energy>=5)this.fire();
  this.collide(this.pos,1.55);
  if(this.stepTime<=0&&speed>4.8&&this.pos.y<.3){
   this.stepTime=this.vehicle?.083:.205;
   this.fx.dust(this.pos.clone().addScaledVector(forward(this.yaw),-.93),this.vehicle?.84:.53)
  }
  this.sound.engine(this.flight?'jet':this.vehicle?(this.id===2?'tank':'car'):'off',min(1,speed/35));
  p.time=this.elapsed;p.hurt=this.hit/.27;
  p.phase+=min(speed,16)*dt*1.24;p.run=ease(p.run,min(speed*.158,1),13,dt);
  p.bank=ease(p.bank,bank,5,dt);
  this.root.position.copy(this.pos);
  this.root.rotation.set(this.flight?clamp(this.vy*.024,-.46,.46):0,this.yaw+(this.id===1?2*PI*p.skill:0),this.flight?p.bank*.7:0,'YXZ');
  this.model.pose(p);
  this.enemies(dt);
  for(let j=this.tracers.length-1;j>=0;j--){
   const b=this.tracers[j];b.t-=dt;b.m.scale.x=b.m.scale.y=1.75*max(0,b.t/.092);
   if(b.t<=0){this.fxGroup.remove(b.m);this.tracers.splice(j,1)}
  }
  if(this.foes.length===0&&!this.done){
   if(!this.transition)this.notice(this.round===3?'全歼敌军':'区域已肃清　·　装甲修复',1.66,true);
   this.transition+=dt;
   if(this.transition>1.85){
    if(this.round<3)this.spawn();
    else{this.done=true;this.finish(true)}
   }
  }
  this.cam(dt)
 }
 enemies(dt){
  const hero=this.pos;
  for(const f of this.foes){
   const pos=f.pos,d=dist(pos,hero),p=f.p,root=f.model.root;
   f.cd-=dt;f.hurt=max(0,f.hurt-dt);f.stun-=dt;f.ram-=dt;f.aim-=dt;
   if(f.hp<=0){
    f.dying-=dt;root.position.addScaledVector(f.knock,dt);root.position.y=sin(f.dying/.36*PI)*1.9;
    root.rotation.x+=dt*6.6;root.scale.setScalar(f.scale*max(0,f.dying/.36)**.44);
    if(f.dying<=0)root.visible=false;continue
   }
   let speed=0;
   const toward=yawAt(pos,hero);
   const offset=angle(toward,this.view),behind=d*cos(offset),lateral=Math.abs(d*sin(offset));
   const obscuring=hero.y<3.5&&behind>1.2&&behind<11.8*this.zoom&&lateral<2.75;
   for(let mat of f.model.armor){
    mat.opacity=ease(mat.opacity,obscuring?.22:1,20,dt);
    const fade=mat.opacity<.987;
    if(fade!==mat.transparent){mat.transparent=fade;mat.depthWrite=!fade;mat.needsUpdate=true}
   }
   if(f.stun<=0){
    f.yaw+=angle(toward,f.yaw)*(1-Math.exp(-7*dt));
    if(f.attack>0){
     f.attack+=dt/(f.big?.71:.86);
     if(!f.hit&&f.attack>=.49){
      f.hit=true;
      if(d<5.08&&hero.y<3.6)this.damage(f.big?24:13,pos)
     }
     if(f.attack>=1){f.attack=0;f.cd=.99+(f.k%4)*.21}
    }else if(d<4.2&&hero.y<3.4&&f.cd<=0){
     f.attack=.001;f.hit=false;
    }else{
     if(d>3.72){
      let move=toward;
      for(const r of this.field.rocks){
       const distRock=dist(pos,r);
       if(distRock<r.r+5&&abs(angle(yawAt(pos,r),toward))<1.03){
        const offset=angle(yawAt(pos,r),toward);
        move=toward-(offset>0?1:-1)*1.27;break
       }
      }
      speed=(3.08+(f.k%4)*.43+this.round*.45)*(d>45?1.72:1);
      if(d>8&&d<21)move+=sin(f.k*3.18)*.31;
      pos.addScaledVector(forward(move),speed*dt)
     }
     if(f.cd<0&&d<48&&(hero.y>4.1||d>12)&&(f.big||f.k%3===0||hero.y>4.1)){
      f.cd=2.78+(f.k%4)*.22;f.aim=.26;
      const target=up(hero,this.flight?1:2);
      const accurate=Math.random()<(this.vel.length()>13?.18:.79);
      if(!accurate)target.x+=3.4*f.side;
      this.trace(up(pos,3.02),target,true);
      if(accurate)this.damage(f.big?14:7,pos)
     }
    }
   }
   pos.addScaledVector(f.knock,dt);f.knock.multiplyScalar(Math.exp(-5*dt));
   if(this.vehicle&&hero.y<3.1&&d<4.35&&this.vel.length()>6&&f.ram<=0){
    f.ram=.86;this.hitEnemy(f,this.id===2?104:76,25);this.shake=.179;
    this.fx.dust(pos,1.25)
   }
   if(d<3.21&&hero.y<3.5&&!this.vehicle)pos.addScaledVector(forward(toward),-min(.48,(3.23-d)*.44));
   for(const other of this.foes)if(f.k>other.k&&other.hp>0){
    const d2=dist(pos,other.pos);
    if(d2<3.09){
     let delta=forward(yawAt(other.pos,pos)).multiplyScalar((3.1-d2)*.36);
     pos.add(delta);other.pos.sub(delta)
    }
   }
   this.collide(pos,1.42);
   root.position.copy(pos);root.rotation.set(f.stun>0?.1:0,f.yaw,0);
   p.phase+=speed*dt*1.84;p.time=this.elapsed+f.k;p.hurt=f.hurt/.19;
   p.run=ease(p.run,min(1,speed/4),10,dt);
   p.attack=f.attack;p.combo=f.k%3;p.aim=f.aim>0?1:0;f.model.pose(p)
  }
  this.foes=this.foes.filter(f=>f.model.root.visible)
 }
 cam(dt){
  const form=this.pose.morph,jet=this.id===1?form:0;
  const offset=3.17-1.04*form-.34*jet;
  this.flashY=ease(this.flashY,this.pos.y+offset,dt===1?30:9,dt);
  const focus=this.pos.clone();focus.y=this.flashY;
  const d=(11.8+form*2.19+jet*3.25+this.pose.boost*1.6)*this.zoom;
  const elev=clamp(this.pitch+.045+form*.073-jet*.055+max(0,this.pos.y-5)*.007,-.048,1.27);
  const cam=this.camera;
  cam.position.copy(focus).addScaledVector(forward(this.view),-cos(elev)*d);cam.position.y+=sin(elev)*d;
  cam.position.y=max(.73,cam.position.y);
  for(const r of this.field.rocks){
   const near=dist(cam.position,r);
   if(near<r.r+2)cam.position.y=max(cam.position.y,(r.r+2-near)*1.32)
  }
  if(this.shake>.004){cam.position.y+=this.shake*sin(this.elapsed*98);cam.position.x+=this.shake*cos(this.elapsed*107)}
  cam.lookAt(focus);cam.updateMatrixWorld();
  if(this.flight)cam.rotateZ(this.pose.bank*.059)
 }
}
