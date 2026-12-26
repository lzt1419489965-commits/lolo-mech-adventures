import {Vector3} from 'three';

const {min,max,cos,sin,hypot}=Math;
const aimAt=new Vector3();

// Use one aim solution for the sight, the machine cannon and the lock key.
// A small hysteresis keeps the sight on a unit crossing a crowded formation.
export function acquire(g){
  if(g.target?.hp>0)return g.target;
  let score=Infinity,pick=null;
  const yaw=g.flight?g.yaw:g.view,dx=-sin(yaw),dz=-cos(yaw);
  for(const f of g.foes){
    if(f.hp<=0||f.retreating)continue;
    const x=f.pos.x-g.pos.x,z=f.pos.z-g.pos.z,d=hypot(x,z);
    const cosine=(x*dx+z*dz)/max(.01,d);
    if(d>115||cosine<(g.flight?.25:.47))continue;
    const priority=d+(1-cosine)*46-(f===g.tracking?1.35:0);
    if(priority<score){score=priority;pick=f}
  }
  return pick;
}

export function prepareVolley(g,foe){
  foe.cd=2.84+(foe.k%4)*.24;
  foe.aim=foe.big?.51:.39;
  foe.charging=true;
}

export function releaseVolley(g,foe){
  if(!foe.charging)return;
  if(foe.stun>0||foe.hp<=0||foe.retreating){
    foe.charging=false;foe.aim=0;return;
  }
  if(foe.aim>0)return;
  foe.charging=false;
  // Only lead the first part of the pilot's motion. After ignition the
  // trajectory stays fixed, so a strafe or a jump can avoid the entire burst.
  const n=foe.big?3:2;
  for(let i=0;i<n;i++){
    const side=i%2?-1:1,dir=foe.yaw;
    const start=foe.pos.clone();
    start.x+=(side*1.04*cos(dir)-.86*sin(dir))*foe.scale;
    start.z+=(-side*1.04*sin(dir)-.86*cos(dir))*foe.scale;
    start.y+=3.01*foe.scale;
    const end=g.pos.clone();
    end.y+=g.vehicle?.99:2.1;
    const duration=.19+min(.61,start.distanceTo(end)/66);
    end.addScaledVector(g.vel,min(.21,duration*.4));
    end.x+=side*(i===2?0:.48)*cos(dir);
    end.z-=side*(i===2?0:.48)*sin(dir);
    const curve=new Vector3(side*cos(dir),0,-side*sin(dir));
    curve.multiplyScalar(min(7,start.distanceTo(end)*.14));
    curve.y=1.75+i*1.45;
    const shot={start,end,curve,pos:start.clone(),time:-i*.047,duration,
      damage:(foe.big?14:8)*foe.rank.attack};
    g.incoming.push(shot);
  }
  g.fx.sparks(g.incoming[g.incoming.length-n].start,0xff8337,4);
  foe.aim=.18;
}

export function stepVolley(g,dt){
  aimAt.copy(g.pos);
  aimAt.y+=g.vehicle?.99:2.1;
  let live=0;
  for(const b of g.incoming){
    b.time+=dt;
    const t=min(1,max(0,b.time/b.duration));
    b.pos.lerpVectors(b.start,b.end,t).addScaledVector(b.curve,4*t*(1-t));
    if(!g.mission?.withdrawing&&b.pos.distanceToSquared(aimAt)<(g.vehicle?2.9:3.6)){
      g.damage(b.damage,b.start);
      g.fx.sparks(b.pos,0xffab45,4);
    }else if(t>=1){
      g.fx.sparks(b.pos,0xff8d33,4);
      if(b.pos.y<3.6)g.fx.dust(b.pos,.75);
    }else if(!g.mission?.withdrawing)g.incoming[live++]=b;
  }
  g.incoming.length=live;
}
