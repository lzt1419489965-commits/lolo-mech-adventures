import * as T from 'three';
import {rest,makeModel} from './roster.js';
import {Mission} from './mission.js';
import {beginRun, awardXP, opponent, missionReward} from './levels.js';
import {combatState,combatTime,dynamicDefault,windUp,specialStep,strikeFeedback,frameBattle} from './combat-motion.js';
import {acquire,prepareVolley,releaseVolley,stepVolley} from './engagement.js';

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
  this.mission=null;this.dynamic=dynamicDefault();
  this.all=[];this.foes=[];this.incoming=[];
 }
 clear(){
  this.mission?.dispose();this.mission=null;
  this.heldOnArrival=null;
  this.fx.clear();this.all.forEach(m=>m.root.visible=false);
  this.incoming.length=0;this.tracking=null;
  this.sound.engine('off',0);this.foes=[];this.target=null;
 }
 start(model,spec,mission=null,growth=beginRun(spec)){
  this.clear();
  this.rig=combatState();this.frameStep=0;
  Object.assign(this,{model,spec,growth,root:model.root,id:spec.id,pose:rest(),pos:new V(),vel:new V(),
   hp:growth.rank.maxHP,energy:100,elapsed:0,kills:0,round:0,transition:0,chain:0,chainTime:0,best:0,
   yaw:0,view:0,pitch:.204,zoom:1,scroll:0,orbit:0,shake:0,lock:false,
   dash:0,dashCD:0,jetSpeed:0,alt:false,altitude:1.6,bank:0,
   lifting:false,exhausted:false,jumpAt:-10,
   lastSwing:-10,vy:0,attack:null,queue:0,fireCD:0,special:null,skillCD:0,
   invuln:0,hit:0,lastHit:-2,combo:0,stepTime:0,done:false,flash:0,flashY:0});
  this.maxHP=this.hp;this.root.visible=true;
  if(mission)this.mission=new Mission(this,mission);
  this.root.scale.setScalar(1);this.root.position.copy(this.pos);this.root.rotation.set(0,0,0,'YXZ');this.model.pose(this.pose);
  this.camera.fov=54;this.camera.updateProjectionMatrix();this.spawn();this.tracking=acquire(this);this.cam(1)
 }
 spawn(){
  const player=this.pos;
  this.round++;this.transition=0;this.hp=min(this.maxHP,this.hp+this.maxHP*.28);
  if(this.round===1)this.skillCD=0;this.energy=100;
  const wave=this.mission?.waves[this.round-1];
  const count=wave?.length??waveSizes[this.round-1], ncol=Math.ceil(count/2);
  const base=player.length()>94?yawAt(player,new V()):this.view;
  for(let i=0;i<count;i++){
   const kind=wave?.[i]??(this.round===3&&i===2?6:this.round>1&&i%4===1?7:8);
   let model=this.all.find(m=>m.kind===kind&&!m.root.visible);
   if(!model){
    model=makeModel(kind);model.kind=kind;this.scene.add(model.root);this.all.push(model)
   }
   model.root.visible=true;
   const big=this.mission?this.mission.isBoss(i):kind===6,scale=big?1.23:.87;
   const rear=i>=ncol,spread=this.mission?6:7.6;
   const pos=player.clone().addScaledVector(forward(base),this.round===1?25+(rear?(this.mission?8:12):0):24+Math.floor(i/ncol)*16+(i%3)*2.3);
   pos.addScaledVector(forward(base-PI/2),((i%ncol)-(ncol-1)/2)*(this.round===1?spread:8.2)+(rear?2:0));pos.y=0;
   this.mission?.placeEnemy(pos,i,count);
   if(!this.mission?.training)this.collide(pos,1.52);
   model.root.position.copy(pos);model.root.scale.setScalar(scale);
   const rank=opponent(kind,big,this.round,this.mission,this.growth.start.level);
   const baseHP=this.mission?this.mission.health(kind,big):big?425:kind===7?156:72+this.round*12;
   const hp=Math.round(baseHP*rank.health);
   const f={model,pos,scale,rank,hp,maxHP:hp,big,phase:i,spin:0,yaw:yawAt(pos,this.pos),cd:(this.mission?1.25:.69)+i*.19,
     stun:0,hurt:0,knock:new V(),ram:0,k:i,attack:0,aim:0,dying:0,hit:false,p:rest(),side:i%2?1:-1};
   if(this.mission?.gate&&i%2===0)f.siege=this.mission.gate;
   if(!model.armor&&!this.mission?.training){
    model.armor=new Set();
    model.root.traverse(m=>{
     if(!m.material)return;
     if(m.material.isMeshBasicMaterial)m.material=m.material.clone();
     model.armor.add(m.material)
    })
   }
   if(model.armor)for(let mat of model.armor){mat.opacity=1;mat.transparent=false;mat.depthWrite=true}
   this.foes.push(f);model.root.rotation.set(0,f.yaw,0);model.pose(f.p)
  }
  if(this.mission)this.mission.announce();
  else this.notice('第 '+this.round+' 波　·　'+(this.round===3?'金铁兽参战':'铁兽来袭'),1.75,true)
 }
 collide(pos,r){
  const d=hypot(pos.x,pos.z);if(d>155){pos.x*=155/d;pos.z*=155/d}
  for(const a of this.field.rocks){
   const dx=pos.x-a.x,dz=pos.z-a.z,rad=a.r+r;
   if(abs(dx)>rad||abs(dz)>rad||pos.y>a.r*.99)continue;
   let l=hypot(dx,dz);
   if(l<rad){pos.x=a.x+(l?dx/l:1)*rad;pos.z=a.z+(l?dz/l:0)*rad}
  }
  this.mission?.fort?.collide(pos,r);
  this.mission?.terrain?.collide?.(pos,r);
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
  if(this.mission?.changing)return;
  this.lock=false;this.target=null;this.view-=dx*.0054;
  this.pitch=clamp(this.pitch+dy*.0035,-.048,1.14);this.orbit=1.23;
 }
 press(code){
  if(this.done||this.mission?.changing)return;
  this.heldOnArrival?.delete(code);
  if(code==='KeyC'){
   if(this.alt&&this.mission?.waypoint){
    this.lock=false;this.target=null;
    this.view=this.yaw=yawAt(this.pos,this.mission.waypoint);
    this.orbit=0;
    if(this.mission.flight)this.altitude=this.mission.waypoint.y;
    this.notice(this.mission.flight?'已校准航向和高度':'已对准下一道光门',1);return
   }
   this.target=this.lock?null:acquire(this)??this.nearest();
   const missing=!this.lock&&!this.target;
   this.lock=!!this.target;
   this.notice(missing?'暂无可锁定的目标':this.lock?'目标已锁定':'已解除锁定',.91);return
  }
  if(code==='Tab'){
   if(!this.spec.form){this.notice('当前角色仅有机甲形态',1.3);return}
   if(this.special)return;
   this.alt=!this.alt;this.attack=null;this.queue=0;this.dash=0;this.lock=false;this.target=null;
   if(this.alt){
    this.jetSpeed=18;this.yaw=this.view;
    this.altitude=this.mission?.flight?this.mission.waypoint.y:max(this.pos.y,1.7)
   }
   this.sound.play('morph');this.notice(this.alt?this.spec.form+'形态':'机甲形态',1.15);return
  }
  if(this.alt||this.pose.morph>0)return;
  if(code==='KeyQ'&&!this.special){
   if(this.skillCD>0){this.notice('绝招冷却中',.75);return}
   windUp(this);
  }
  if(this.special)return;
  if(code==='Space'&&this.pos.y<.06&&this.vy<=0){
   this.vy=12.4;this.jumpAt=this.elapsed;this.sound.play('jump');this.fx.dust(this.pos,1)
  }
  if(code==='KeyJ'||code==='Mouse0')this.queue=.25;
  if((code==='ShiftLeft'||code==='ShiftRight')&&this.dashCD<=0&&this.energy>=17){
   this.dash=.235;this.dashCD=.64;this.energy-=17;this.invuln=max(this.invuln,.28);
   this.sound.play('dash');this.fx.dust(this.pos,1.28)
  }
 }
 hitEnemy(f,amount,impulse,origin=this.pos,power=this.growth.rank.power){
  if(f.hp<=0||this.done)return;
  if(this.mission?.training){
   if(!this.mission.linked){this.mission.stagger(f);return}
   amount=f.hp
  }
  if(!this.mission?.training)amount*=power;
  const dealt=min(f.hp,amount);
  const dir=forward(yawAt(origin,f.pos));
  f.hp-=amount;f.stun=.2+(impulse>10?.23:0);f.hurt=.19;f.attack=0;f.knock.copy(dir).multiplyScalar(impulse);
  this.chain++;this.chainTime=2.1;this.best=max(this.chain,this.best);
  this.fx.sparks(up(f.pos,1.92),this.id===1?ice:gold,impulse>10?14:6);
  const before=this.growth.rank.level;
  if(f.hp<=0&&f.rank.xp)awardXP(this,f.rank.xp);
  strikeFeedback(this,f,dealt,impulse,dir,before<this.growth.rank.level);
  if(f.hp<=0){
   if(f.big&&this.mission?.type==='duel'){this.mission.withdraw();return}
   this.kills++;f.dying=.74;f.knock.copy(dir).multiplyScalar(impulse>10?14:8.7);
   this.shake=max(this.shake,.117);
   if(this.elapsed-this.lastHit>.082){this.sound.play('boom');this.lastHit=this.elapsed}
  }else if(this.elapsed-this.lastHit>.088){this.sound.play('hit');this.lastHit=this.elapsed}
 }
 damage(value,source){
  if(this.invuln>0||this.done)return;
  this.rig.threatAt=this.elapsed;this.rig.threatYaw=yawAt(this.pos,source);
  const blocked=this.pose.block>.35&&this.energy>4;
  if(blocked){
   this.energy=max(0,this.energy-5);
   const clash=up(this.pos,this.id===0?3.15:2.39).addScaledVector(forward(yawAt(this.pos,source)),1.7);
   this.sound.play('guard');this.fx.sparks(clash,ice,15);
   this.fx.strike.contact(clash,ice,true);this.rig.guardAt=this.elapsed;
   this.invuln=.25;this.shake=.062;return
  }
  this.hp=max(0,this.hp-value);this.invuln=.58;this.hit=.27;this.shake=.16;
  this.fx.sparks(up(this.pos,this.flight?1:2),0xff6a33,12);this.sound.play('hurt');
  this.vel.addScaledVector(forward(yawAt(source,this.pos)),6);
  if(!this.hp){this.fx.blast(up(this.pos),0xff6633,1.62);this.resolve(false,'机甲受损')}
 }
 resolve(win,reason=''){
  if(this.done)return;
  this.done=true;
  if(win)awardXP(this,missionReward(this.mission),true);
  if(this.mission)this.mission.failure=reason;
  this.finish(win)
 }
 closeCombat(dt,held){
  const p=this.pose,slow=this.id===2||this.id===5;
  p.attack=p.skill=0;
  if(this.special){specialStep(this,dt);return}
  if(this.alt||p.morph>.001)return;
  if((held||this.queue>0)&&!this.attack&&p.block<.5){
   this.queue=0;
   this.combo=this.elapsed-(this.lastSwing??-9)>.86?0:(this.combo+1)%3;
   this.lastSwing=this.elapsed;
   this.attack={t:0,duration:(slow?.49:.365)+(this.combo===2?.11:0),hit:false};
   const f=this.target?.hp>0&&dist(this.target.pos,this.pos)<8.6?this.target:this.nearest(8.6);
   if(f){
    this.yaw=yawAt(this.pos,f.pos);
    if(this.pos.y>3.5){
     this.attack.dive=this.pos.y;this.vy=0;
    }
   }
   this.sound.play('slash')
  }
  if(!this.attack)return;
  const a=this.attack;a.t+=dt;p.attack=min(1,a.t/a.duration);p.combo=this.combo;
  if(a.dive&&p.attack<=.5){
   this.pos.y=a.dive*(1-T.MathUtils.smoothstep(p.attack,0,.42));
   this.vy=0;
   if(!a.landed&&p.attack>=.42){this.fx.dust(this.pos,1.37);a.landed=true}
  }
  if(p.attack<.39)this.pos.addScaledVector(forward(this.yaw),dt*(this.combo===2?7.7:5.6));
  if(p.attack>=.27&&!a.trail){
   a.trail=true;
   const side=this.combo===1?-1:1;
   const bank=this.combo===2?-.61:.24*side;
   if(!this.model.blade)this.fx.slash(up(this.pos,this.id===0?2.38:2.1),this.yaw,this.spec.tint,slow?5.91:5.14,side,bank);
  }
  if(p.attack>=.42&&!a.hit){
   a.hit=true;
   const strong=this.combo===2,r=slow?6.44:5.69,power=this.growth.rank.power;
   for(const f of this.foes){
    const d=dist(f.pos,this.pos);
    if(d>r||f.hp<=0||this.pos.y>4)continue;
    if(d<2.7||strong||abs(angle(yawAt(this.pos,f.pos),this.yaw))<1.53){
     this.hitEnemy(f,this.spec.atk*(strong?.68:slow?.53:.452),strong?13:3.9,this.pos,power);
     this.shake=strong?.16:.065
    }
   }
  }
  if(p.attack>=1)this.attack=null
 }
 trace(a,b,hostile){this.fx.trails.trace(a,b,hostile)}
 fire(){
  const jet=this.flight,aim=jet?this.yaw:this.view;
  const f=this.tracking=acquire(this);
  this.rig.recoil=1;this.rig.shotAt=this.elapsed;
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
  this.frameStep=dt=combatTime(this,dt);
  if(this.done||dt<.000001)return;
  this.elapsed+=dt;
  const startX=this.pos.x,startY=this.pos.y,startZ=this.pos.z;
  if(this.mission?.changing){this.mission.changeStep(dt,keys);return}
  if(this.heldOnArrival){
   for(const code of this.heldOnArrival)if(!keys.has(code))this.heldOnArrival.delete(code);
   if(!this.heldOnArrival.size)this.heldOnArrival=null
  }
  for(const k of ['invuln','hit','dash','dashCD','fireCD','queue','chainTime','skillCD','orbit','stepTime'])this[k]=max(0,this[k]-dt);
  if(!this.chainTime)this.chain=0;
  this.shake*=Math.exp(-8*dt);
  const p=this.pose,down=k=>keys.has(k)&&!this.heldOnArrival?.has(k),dx=+down('KeyD')-down('KeyA'),dz=+down('KeyW')-down('KeyS'),
    moving=dx!==0||dz!==0,turn=+down('ArrowLeft')-down('ArrowRight'),sprint=(down('ShiftLeft')||down('ShiftRight'))&&this.energy>1;
  if(turn)this.look(-turn*dt*382,0);
  this.pitch=clamp(this.pitch+(down('ArrowDown')-down('ArrowUp'))*dt,-.048,1.14);
  if(this.lock&&!(this.target?.hp>0))this.target=acquire(this)??this.nearest();
  if(this.target&&!this.flight)this.view+=angle(yawAt(this.pos,this.target.pos),this.view)*(1-Math.exp(-7*dt));
  else if(this.dynamic&&this.orbit<=0&&!moving&&(this.special||this.attack)){
   const a=angle(this.yaw,this.view);
   this.view+=clamp(a,-1.34,1.34)*(1-Math.exp(-dt*6.3));
  }
  const old=p.morph;
  p.morph=clamp(p.morph+(this.alt?1:-1)*dt/(this.id===1?1.23:.92),0,1);
  const morphing=p.morph>0&&p.morph<1;
  const held=down('Mouse0')||down('KeyJ'),shoot=down('KeyE')||(this.flight&&held);
  const guard=(down('Mouse2')||down('KeyF')||down('KeyK'))&&!this.alt&&!morphing&&!this.special&&!this.attack&&this.energy>1;
  if(this.energy<1.05)this.exhausted=true;
  if(this.energy>=16)this.exhausted=false;
  const boosting=sprint&&!this.exhausted&&!this.special&&((moving&&!guard)||this.flight);
  this.lifting=!this.alt&&!morphing&&!guard&&!this.attack&&!this.special&&!this.exhausted&&
    !this.mission?.waypoint&&down('Space')&&!down('KeyX')&&this.elapsed-this.jumpAt>.15&&this.energy>1;
  p.block=ease(p.block,guard?1:0,16,dt);
  p.boost=ease(p.boost,boosting||this.dash>0?1:0,13,dt);
  const drain=(boosting?13:guard?2:0)+(this.lifting?18:0);
  this.energy=clamp(this.energy+dt*(drain?-drain:this.growth.rank.regen),0,100);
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
   const sprintGain=this.vehicle?1.72:this.pos.y>.4?2.6:2.05;
   const s=this.dash?37:(moving?speed*(boosting?sprintGain:1)*(guard?.47:this.attack?.31:1):0);
   desired=forward(this.vehicle?this.yaw:facing).multiplyScalar((this.vehicle?(dz<0?-.61:dz):1)*s*(morphing?.26:this.special?0:1));
   if(this.id===1&&this.alt&&p.morph>.56){this.pos.y=ease(this.pos.y,this.altitude,3,dt);this.vy=0}
   else if(!this.special){
    if(this.lifting)this.vy=ease(this.vy,clamp((15-this.pos.y)*3.8,-15,11),9,dt);
    else if(down('KeyX')&&this.pos.y>0&&!morphing)this.vy=ease(this.vy,-25,14,dt);
    else this.vy-=dt*31;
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
  const travel=hypot(this.pos.x-startX,this.pos.z-startZ);
  this.rig.speed=ease(this.rig.speed??0,hypot(travel,this.pos.y-startY)/dt,16,dt);
  if(this.stepTime<=0&&speed>4.8&&this.pos.y<.3){
   this.stepTime=this.vehicle?.083:.205;
   this.fx.dust(this.pos.clone().addScaledVector(forward(this.yaw),-.93),this.vehicle?.84:.53)
  }
  this.sound.engine(this.flight?'jet':this.vehicle?(this.id===2?'tank':'car'):'off',min(1,speed/35));
  p.time=this.elapsed;p.hurt=this.hit/.27;
  const coast=(!this.alt&&!this.special&&!this.attack&&!morphing&&!guard)?max(p.air*.76,p.boost):0;
  p.glide=ease(p.glide||0,coast,16,dt);
  const slide=(cos(this.yaw)*this.vel.x-sin(this.yaw)*this.vel.z)/20;
  p.slide=ease(p.slide||0,clamp(slide,-1,1)*coast,14,dt);
  p.phase+=min(travel,.26)*(1-p.glide*.88)*1.24;
  p.run=ease(p.run,min(speed*.158,1)*(1-p.glide*.93),13,dt);
  p.bank=ease(p.bank,bank,5,dt);
  this.root.position.copy(this.pos);
  this.root.position.y+=(.19+.058*sin(this.elapsed*13))*p.glide*(1-p.air);
  const tilt=this.id===0?0:p.glide*(.11+.083*p.air);
  this.root.rotation.set(this.flight?clamp(this.vy*.024,-.46,.46):-tilt,
    this.yaw,this.flight?p.bank*.7:-p.slide*.119,'YXZ');
  this.model.pose(p);
  this.enemies(dt);
  if(!this.done)stepVolley(this,dt);
  this.tracking=acquire(this);
  this.fx.trails.step(this,dt);
  if(this.mission&&!this.done)this.mission.update(dt);
  if(this.foes.length===0&&!this.done&&this.mission?.type!=='escape'){
   const last=this.round===(this.mission?.waves.length??waveSizes.length);
   if(!this.transition&&!this.mission?.withdrawing)this.notice(last?(this.mission?.victory??'全歼敌军'):'区域已肃清　·　装甲修复',1.66,true);
   this.transition+=dt;
   if(this.transition>(last&&this.mission?1.05:1.85)){
    if(last)this.resolve(true);
    else this.spawn()
   }
  }
  this.cam(dt)
 }
 enemies(dt){
  const hero=this.pos;
  for(const f of this.foes){
   if(this.done)break;
   const pos=f.pos,target=f.siege??hero,d=dist(pos,target),p=f.p,root=f.model.root;
   f.cd-=dt;f.hurt=max(0,f.hurt-dt);f.stun-=dt;f.ram-=dt;f.aim-=dt;
   releaseVolley(this,f);
   if(f.retreating){this.mission.retreatStep(f,dt);continue}
   if(f.hp<=0){
    f.dying-=dt;
    const t=clamp(1-f.dying/.74,0,1),land=min(t/.77,1);
    if(!f.exploded&&t>=.24+.073*(f.k%5)){
     f.exploded=true;this.fx.blast(up(root.position,1.45),0xff8936,f.big?.73:.42);
    }
    root.position.addScaledVector(f.knock,dt);
    f.knock.multiplyScalar(Math.exp(-3.5*dt));
    root.position.y=pos.y+land*(1-land)*5.42+.46*land;
    root.rotation.set(1.34*land,f.yaw+f.side*.53*land,f.side*.33*land,'YXZ');
    if(land>=1&&!f.fallen){f.fallen=true;this.fx.dust(root.position,1.26)}
    root.scale.setScalar(f.scale*(1-T.MathUtils.smoothstep(t,.78,1)));
    if(f.dying<=0)root.visible=false;continue
   }
   if(this.mission?.training){this.mission.hover(f);continue}
   let speed=0;
   const toward=yawAt(pos,target);
   const heroYaw=f.siege?yawAt(pos,hero):toward,heroDistance=f.siege?dist(pos,hero):d;
   // Test against the real, laterally offset camera-to-pilot segment.
   const cam=this.camera.position,cx=cam.x-hero.x,cz=cam.z-hero.z;
   const fraction=clamp(((pos.x-hero.x)*cx+(pos.z-hero.z)*cz)/max(.1,cx*cx+cz*cz),0,1);
   const sideGap=hypot(pos.x-hero.x-fraction*cx,pos.z-hero.z-fraction*cz);
   const sightY=hero.y+2.15+(cam.y-hero.y-2.15)*fraction;
   const obscuring=fraction>.09&&sideGap<2.67&&sightY<pos.y+5.4*f.scale;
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
      if(d<5.08&&target.y<3.6){
       if(f.siege)this.mission.hitGate(f);
       else this.damage((f.big?24:13)*f.rank.attack,pos)
      }
     }
     if(f.attack>=1){f.attack=0;f.cd=.99+(f.k%4)*.21}
    }else if(d<4.2&&target.y<3.4&&f.cd<=0){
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
     if(!f.siege&&!f.charging&&f.cd<0&&d<59&&(hero.y>4.1||d>12)&&(f.big||f.k%3===0||hero.y>4.1&&f.k%2===0)){
      prepareVolley(this,f)
     }
    }
   }
   pos.addScaledVector(f.knock,dt);f.knock.multiplyScalar(Math.exp(-5*dt));
   if(this.vehicle&&hero.y<3.1&&heroDistance<4.35&&this.vel.length()>6&&f.ram<=0){
    f.ram=.86;this.hitEnemy(f,this.id===2?104:76,25);this.shake=.179;
    this.fx.dust(pos,1.25)
   }
   if(heroDistance<3.21&&hero.y<3.5&&!this.vehicle)pos.addScaledVector(forward(heroYaw),-min(.48,(3.23-heroDistance)*.44));
   for(const other of this.foes)if(f.k>other.k&&other.hp>0){
    const d2=dist(pos,other.pos);
    if(d2<3.09){
     let delta=forward(yawAt(other.pos,pos)).multiplyScalar((3.1-d2)*.36);
     pos.add(delta);other.pos.sub(delta)
    }
   }
   this.collide(pos,1.42);
   const reaction=f.kick?clamp((this.elapsed-f.struckAt)/.39,0,1):1;
   const kick=sin(reaction*PI)*(f.kick||0);
   root.position.copy(pos);root.position.y+=kick*kick*.57;
   root.rotation.set(kick*.51,f.yaw,kick*(f.roll||0),'YXZ');
   p.phase+=speed*dt*1.84;p.time=this.elapsed+f.k;p.hurt=f.hurt/.19;
   p.run=ease(p.run,min(1,speed/4),10,dt);
   p.attack=f.attack;p.combo=f.k%3;p.aim=f.aim>0?1:0;f.model.pose(p)
  }
  this.foes=this.foes.filter(f=>f.model.root.visible)
 }
 cam(dt){frameBattle(this,dt)}
}
