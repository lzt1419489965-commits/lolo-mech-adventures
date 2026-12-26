import * as T from 'three';

const {sin,cos,atan2,hypot,abs,max,min,PI}=Math;
const angle=(a,b)=>atan2(sin(a-b),cos(a-b));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=(a,b,s,dt)=>mix(a,b,1-Math.exp(-s*dt));
const smooth=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
const clamp=T.MathUtils.clamp;

// Style, duration, apex height, maximum forward travel and impact radius.
// The 0.5 key of every existing pose rig is its contact pose.
const actions=[
 ['fire',1.18,3.48,16.2,10.9], ['ice',1.10,3.02,17,11.0],
 ['earth',1.38,5.24,12.4,12.4], ['tide',1.23,4.3,15.7,11.75],
 ['claw',1.00,1.86,17.4,10.7], ['thunder',1.32,4.6,13.3,12.8],
 ['gold',1.08,2.29,15,10.8], ['silver',1.08,2.12,14.8,10.7],
 ['steel',1.07,1.93,14,10.7]
];
const CAMERA_KEY='luoluo.combat.camera.v1';
export function dynamicDefault(){
  try{
    const pref=localStorage.getItem(CAMERA_KEY);
    if(pref!=null)return pref==='dynamic';
  }catch{}
  return !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}
export function toggleCamera(game){
  game.dynamic=!game.dynamic;
  try{localStorage.setItem(CAMERA_KEY,game.dynamic?'dynamic':'steady')}catch{}
}
export function combatState(view=0){
  return {angle:view,bank:0,weight:0,impact:0,stop:0,slow:0,events:[],
    boost:0,recoil:0,strafe:0,aimPitch:0,lift:0,guardAt:-10,shotAt:-10,threatAt:-10};
}

// Stop both rigs on contact, then let a finishing blow breathe briefly.
// Use one clock for movement, particles and friendly support.
export function combatTime(game,dt){
  const rig=game.rig;
  if(!game.dynamic||game.mission?.changing){rig.stop=rig.slow=0;return dt}
  if(rig.stop>0){
    const frozen=min(dt,rig.stop);
    dt-=frozen;rig.stop-=frozen;
  }
  if(rig.slow>0){
    const t=min(dt,rig.slow);
    dt-=t*.47;rig.slow-=t;
  }
  return dt;
}

export function windUp(g) {
  const [style,duration,height,reach,radius]=actions[g.id]??actions[8];
  const heavy=style==='earth'||style==='thunder';
  const preferred=g.target?.hp>0?g.target:null;
  const target=preferred??g.nearest(reach+radius+1,g.view,PI*.57)??g.nearest(11);
  let distance=8;
  if(target) {
    const dx=g.pos.x-target.pos.x,dz=g.pos.z-target.pos.z;
    g.yaw=atan2(dx,dz);
    distance=clamp(hypot(dx,dz)-(heavy?2.25:3.36),0,reach);
  }else g.yaw=g.view;
  g.special={t:0,duration,height,style,radius,heavy,hit:false,start:g.pos.y,
    distance,travel:0,direction:new T.Vector3(-sin(g.yaw),0,-cos(g.yaw)),target};
  g.vel.set(0,0,0);g.vy=0;g.attack=null;g.queue=g.dash=0;
  g.skillCD=6.5;g.invuln=duration;
  g.fx.strike.charge(g.pos,g.spec.tint,heavy);
  g.sound.play('charge');
  g.notice(g.mission?.training?'立即按 R　·　流影电光闪':g.spec.skill,duration,true);
}

export function specialStep(g,dt){
  const a=g.special,{style,heavy,radius:r,direction}=a;
  a.t+=dt;
  const q=min(1,a.t/a.duration);
  const c=style==='tide'?0x6dcfff:g.spec.tint;
  // A coiled start, a crest with the weapon raised, a much faster descent.
  const launch=clamp((q-.065)/.244,0,1);
  const drop=clamp((q-.324)/.176,0,1);
  const arc=(2*launch-launch*launch)*(1-drop*drop);
  g.pose.skill=q;
  if(q<.5){
    const travel=a.distance*smooth(.076,.517,q);
    g.pos.addScaledVector(direction,travel-a.travel);
    a.travel=travel;
    g.pos.y=a.start*(1-smooth(0,.5,q))+arc*a.height;
    if(q>=.08&&!a.lifted){
      g.fx.dust(g.pos,heavy?1.7:1.13);a.lifted=true;
    }
    if(q>=.34&&!a.whoosh){
      a.whoosh=true;g.sound.play('slash');
      if(!heavy&&style!=='fire'){
        const at=g.pos.clone();at.y+=2.28;
        g.fx.slash(at,g.yaw,c,4.85,1,style==='tide'?.38:-.24);
      }
    }
  }else if(!a.hit){
    a.hit=true;
    g.pos.y=0;
    g.pos.addScaledVector(direction,a.distance-a.travel);
    g.collide(g.pos,1.55);
    g.shake=heavy?.30:.217;
    g.rig.impact=1;
    // Keep the light and the recoil at the actual landing position even
    // when a bridge edge or a boulder interrupted forward travel.
    g.sound.play(heavy?'quake':'boom');
    if(heavy)g.fx.quake(g.pos,c,r);
    if(style==='ice')g.fx.freeze(g.pos,g.yaw,r);
    g.fx.strike.release(g.pos,g.yaw,style,c,r);
    const power=g.growth.rank.power;
    for(const f of g.foes){
      if(f.hp<=0)continue;
      const d=hypot(f.pos.x-g.pos.x,f.pos.z-g.pos.z);
      if(d<r+1)g.hitEnemy(f,g.spec.atk*(1.7-.62*d/(r+1)),heavy?24:21,g.pos,power);
    }
  }
  if(q>=.61&&!a.turn&&!heavy&&style!=='fire'){
    a.turn=true;
    const at=g.pos.clone();at.y+=2.2;
    g.fx.slash(at,g.yaw,c,6.2,-1,.26);
  }
  if(q>=1)g.special=null;
}

export function strikeFeedback(g,f,amount,impulse,dir,upgraded){
  const rig=g.rig, heavy=impulse>10, special=impulse>=20&&!g.vehicle;
  const hit=f.pos.clone();
  hit.addScaledVector(dir,-1.11*f.scale);
  hit.y+=(f.big?2.92:1.98);
  f.struckAt=g.elapsed;
  f.kick=heavy?(f.big?.53:1):.21;
  f.roll=sin(f.yaw-g.yaw)*.47+f.side*.18;
  const live=rig.events;
  // Group sustained fire on a single target, not one number per frame.
  const last=live.find(e=>e.foe===f&&g.elapsed-e.at<.3&&!e.kill);
  if(last){
    last.amount+=amount;last.at=g.elapsed;last.heavy||=heavy;last.kill=f.hp<=0;last.pos.copy(hit);
  }else{
    if(live.length===10)live.shift();
    live.push({pos:hit.clone(),at:g.elapsed,foe:f,heavy,amount,kill:f.hp<=0});
  }
  if(impulse>=3){
    g.fx.strike.contact(hit,heavy?g.spec.tint:0xffca6c,heavy,f.side);
    rig.impact=max(rig.impact,heavy?.75:.24);
    rig.stop=max(rig.stop,special?.059:heavy?.042:.019);
  }
  if(f.hp<=0){
    if(f.big||special||heavy&&g.foes.filter(o=>o.hp>0).length===0){
      rig.slow=max(rig.slow,f.big?.28:.13);
    }
    if(f.rank.xp)g.fx.strike.absorb(hit,g,upgraded);
  }
}

// Keep the facing used by WASD independent of the brief over-the-shoulder
// framing. Manual orbit, vehicles and driving checkpoints retain priority.
export function frameBattle(g,dt){
  const cam=g.camera,rig=g.rig,form=g.pose.morph,jet=g.id===1?form:0;
  const skill=g.special,q=skill?g.pose.skill:0;
  const route=!!g.mission?.waypoint;
  const free=g.orbit<=0&&!route;
  const target=g.target?.hp>0?g.target:g.tracking;
  const dist=target?.hp>0?hypot(target.pos.x-g.pos.x,target.pos.z-g.pos.z):99;
  const near=1-smooth(4,15,dist);
  const action=skill?smooth(0,.23,q)*(1-smooth(.62,1,q)):0;
  const engaged=!!(g.attack||g.lock||g.chainTime>1.23||skill);
  const want=free&&form<.01?max(near*(engaged?1:.63),action):0;
  const speed=g.vel.length();
  const rush=max(g.dash>0?1:0,g.lifting?.64:0,
    g.pose.boost*smooth(3,13,speed),smooth(24,51,speed),skill?smooth(.09,.3,q)*(1-smooth(.41,.52,q)):0);
  rig.boost=ease(rig.boost,rush,rush>rig.boost?18:5.7,dt);
  rig.impact*=Math.exp(-dt*9);
  rig.recoil*=Math.exp(-dt*12);
  rig.weight=ease(rig.weight,want,want>rig.weight?9:6,dt);
  const w=g.dynamic?rig.weight:near*.49;
  const sweep=g.dynamic?action:0,force=g.dynamic?rig.impact:0,boost=g.dynamic?rig.boost:0;
  // A lateral pivot keeps the line of fire just inside the sight. It recedes
  // in close quarters and centres when the pilot steers towards a waypoint.
  const wide=clamp((cam.aspect-.7)/.95,.15,1);
  const lateral=cos(g.view)*g.vel.x-sin(g.view)*g.vel.z;
  rig.strafe=ease(rig.strafe,clamp(lateral/19,-1,1),8,dt);
  const shift=route?0:wide*(1-.91*form+1.07*jet);
  const shoulder=(4.78+boost*1.3-2.28*w-.74*action+jet*1.17)*shift*min(1,g.zoom);
  const align=free?Math.asin(clamp(shoulder/max(15,dist),0,.29)):0;
  const turn=align+(g.dynamic&&free?(.47+.65*action)*w:0);
  const view=g.view+turn;
  rig.angle+=angle(view,rig.angle)*(1-Math.exp(-dt*(free?14:30)));
  if(dt===1||!g.dynamic||g.orbit>0)rig.angle=view;
  const yaw=rig.angle;
  const raised=smooth(.015,.23,q)*(1-smooth(.345,.51,q));
  const offset=3.04+(g.id===0?.43:0)-1.04*form-.34*jet;
  const chase=g.pos.y*(1-.18*action)+offset-.29*w+raised*(g.id===0?2.06:1.02);
  g.flashY=ease(g.flashY,chase,dt===1?30:skill?17:10,dt);
  const focus=g.pos.clone();focus.y=g.flashY;
  const lead=1.28*w+.5*action+.63*boost;
  focus.x+=cos(yaw)*shoulder-sin(g.view)*lead;
  focus.z-=sin(yaw)*shoulder+cos(g.view)*lead;
  const high=sweep*.165*smooth(.35,.56,q)*(1-smooth(.56,.88,q));
  const d=(12.35+form*1.8+jet*2.64+boost*.92+.61*w+(4.42+(g.id===0?1.5:0))*action-.49*force)*g.zoom;
  const trackY=free&&target?.hp>0&&!skill?Math.min(.89,atan2(max(0,g.pos.y-target.pos.y-1),max(4,dist))):0;
  rig.aimPitch=ease(rig.aimPitch,trackY,8,dt);
  const elev=clamp(g.pitch-.029+form*.144-jet*.066+max(max(0,g.pos.y-5)*.007,rig.aimPitch*.79)
    -.061*w-.041*sweep+high+.045*boost,-.048,1.27);
  const fov=54+boost*10+1.45*action+3.9*force+(g.dynamic?rig.recoil*1.44:0)+max(0,1.12-cam.aspect)*12;
  if(abs(cam.fov-fov)>.02){cam.fov=fov;cam.updateProjectionMatrix()}
  cam.position.set(focus.x+sin(yaw)*cos(elev)*d,max(.73,focus.y+sin(elev)*d),focus.z+cos(yaw)*cos(elev)*d);
  for(const r of g.field.rocks){
    const near=hypot(cam.position.x-r.x,cam.position.z-r.z);
    if(near<r.r+2)cam.position.y=max(cam.position.y,(r.r+2-near)*1.32);
  }
  g.mission?.fort?.adjustCamera(cam.position,focus);
  if(g.dynamic&&g.shake>.004){
    const size=min(.225,g.shake);
    cam.position.y+=size*sin(g.elapsed*98);
    cam.position.x+=size*cos(g.elapsed*107);
  }
  cam.lookAt(focus);
  rig.bank=ease(rig.bank,g.flight?g.pose.bank*.082:-.044*sweep+.023*force-rig.strafe*(.021+boost*.065),11,dt);
  if(g.dynamic)cam.rotateZ(rig.bank);
  cam.updateMatrixWorld();
}
