import {Vector3} from 'three';

const {PI,sin,cos,atan2,min,max,abs,hypot,round}=Math;
const TAU=PI*2;
const clamp=(x,a=0,b=1)=>min(b,max(a,x));
const cyan='#89faff',red='#ff5945',gold='#ffcb75',white='#f5fcff';
const textFace='Arial, "Microsoft YaHei", sans-serif';
const dot=new Vector3(),viewPoint=new Vector3();
const paths={
  E:'M-10 2 L-7 -3 L-1 -3 L1 -5 L10 -5 L10 -2 L3 -1 L0 3 L-3 3 L-5 7 L-8 7 L-7 3 Z M0 -1 L5 -1 M6 -6 L6 -2',
  J:'M-7 7 L-4 4 M-6 1 L-1 6 M-4 3 L6 -8 L9 -9 L8 -5 L-2 5 M-8 -8 L-5 -7 L-2 -3 M3 2 L7 7 M1 6 L6 1',
  F:'M0 -9 L8 -6 L7 2 L4 6 L0 9 L-4 6 L-7 2 L-8 -6 Z M0 -5 L0 5 M-4 -3 L4 -3',
  Shift:'M-9 -1 L0 -8 L9 -1 M-9 5 L0 -2 L9 5 M-6 9 L0 4 L6 9',
  Tab:'M-10 -2 L-6 -7 L5 -7 L10 -2 L10 5 L7 5 L7 7 L4 7 L4 5 L-4 5 L-4 7 L-7 7 L-7 5 L-10 5 Z M-6 -2 L6 -2 M-7 1 L-4 1 M4 1 L7 1'
};

// The sight is painted once per displayed frame, independently of the
// simulation's substeps. Nothing here changes collision or input coordinates.
export function createFlightDisplay(){
  const canvas=document.createElement('canvas');
  canvas.id='flightDisplay';canvas.setAttribute('aria-hidden','true');
  document.getElementById('battle').prepend(canvas);
  const ctx=canvas.getContext('2d');
  const icons=Object.fromEntries(Object.entries(paths).map(([k,path])=>[k,new Path2D(path)]));
  let w=0,h=0,scale=1,center=0,cy=0,r=0,wide=false,route=false,previous=null,snapAt=0;
  function layout(){
    const pw=innerWidth,ph=innerHeight;
    const dpr=min(devicePixelRatio||1,1.7,2560/pw);
    const W=round(pw*dpr),H=round(ph*dpr);
    if(canvas.width!==W||canvas.height!==H){
      canvas.width=W;canvas.height=H;
      scale=min(H/720,W/954);
      w=W/scale;h=H/scale;
      center=w*.5;cy=h*.466;r=min(h*.249,w*.185);
      wide=pw/ph>=1.24&&pw>680;
    }
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.clearRect(0,0,w,h);
    ctx.lineJoin='round';
  }
  function path(points,color,width=1,close=false){
    ctx.beginPath();ctx.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
    if(close){ctx.closePath();ctx.fillStyle=color;ctx.fill()}
    else {ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
  }
  function arc(x,y,radius,a,b,color,width=1){
    ctx.beginPath();ctx.arc(x,y,radius,a,b);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  function label(value,x,y,color=white,size=12,align='center',weight=600){
    ctx.font=weight+' '+size+'px '+textFace;ctx.textAlign=align;
    ctx.textBaseline='middle';ctx.fillStyle=color;
    ctx.lineWidth=2.65;ctx.strokeStyle='rgba(4,18,35,.58)';
    ctx.strokeText(value,x,y);ctx.fillText(value,x,y);
  }
  function radar(g){
    if(!wide)return;
    const x=w*.026,y=h*.039,s=120,c=s*.5,range=60;
    ctx.save();ctx.translate(x,y);
    const panel=[0,11,11,0,s,0,s,s-11,s-11,s,0,s,0,11];
    path(panel,'rgba(6,21,38,.66)',1,true);
    path(panel,'#b6e8ff8c',1.1);
    path([0,28,0,11,11,0,31,0],cyan,1.8);
    path([s-31,s,s-11,s,s,s-11,s,s-30],cyan,1.8);
    ctx.translate(c,c);
    ctx.beginPath();ctx.rect(-c+2,-c+2,s-4,s-4);ctx.clip();
    for(let i=-2;i<3;i++){
      path([-c,i*21,c,i*21],'#e7f9ff17');
      path([i*21,-c,i*21,c],'#e7f9ff17');
    }
    ctx.save();ctx.rotate(g.rig.angle);
    const unit=(c-6)/range;
    for(const stone of g.field.rocks){
      const dx=(stone.x-g.pos.x)*unit,dz=(stone.z-g.pos.z)*unit,sz=stone.r*unit;
      if(abs(dx)>c+sz||abs(dz)>c+sz)continue;
      path([dx-sz,dz-.45*sz,dx+.6*sz,dz-sz,dx+sz,dz+.6*sz,dx-.32*sz,dz+sz],'#bfddd938',1,true);
    }
    ctx.restore();
    arc(0,0,26,0,TAU,'#aaaec572');
    arc(0,0,51,0,TAU,'#accbe165');
    path([0,0,-36,-40,36,-40],'#65deff21',1,true);
    path([-36,-40,0,0,36,-40],'#b7f6ff8c');
    ctx.save();
    ctx.rotate(g.rig.angle);
    function ping(pos,danger,active,boss){
      const dx=pos.x-g.pos.x,dz=pos.z-g.pos.z;
      const s=min(unit,52/max(.1,hypot(dx,dz)));
      const px=dx*s,py=dz*s;
      ctx.save();ctx.translate(px,py);ctx.rotate(-g.rig.angle);
      const rad=boss?5.9:active?4.55:3.38;
      if(active)arc(0,0,rad+3.5,0,TAU,white,1);
      const emblem=[-rad,0,0,-rad,rad,0,0,rad,-rad,0];
      path(emblem,danger?active?'#ffac68':'#ff514a':cyan,1,true);
      path(emblem,danger?'#ffb197':'#ffffff',.81);ctx.restore();
    }
    if(g.mission?.waypoint)ping(g.mission.waypoint,false,true,true);
    if(g.mission?.gate)ping(g.mission.gate,false,false,true);
    for(const f of g.foes)if(f.hp>0&&!f.retreating)ping(f.pos,true,f===g.tracking,f.big);
    ctx.restore();
    path([-5,5,0,-7,5,5,0,3],cyan,1,true);
    path([-5,5,0,-7,5,5],white,1.1);
    label('60 m',55,51,'#e1f7ff',10,'right');
    ctx.restore();
  }

  function meters(g){
    if(!wide)return;
    const strength=clamp(1-.84*g.rig.weight);
    const hp=clamp(g.hp/g.maxHP),en=clamp(g.energy/100);
    const thrust=g.rig.speed??hypot(g.vel.x,g.vy,g.vel.z);
    ctx.save();ctx.translate(center+w*.035,cy);
    ctx.globalAlpha=strength;
    const mode=g.flight?'巡航':g.vehicle?'行驶':g.lifting?'升空':g.pose.block>.5?'防御':'机动';
    const speed=g.dash>0||g.pose.boost>.4?'推进':mode;
    const indicators=[['HP',hp,hp<=.25?'#ff6744':'#67f9de'],['EN',en,en<.17?gold:'#77caff']];
    for(let side=0;side<2;side++){
      const [tag,value,color]=indicators[side];
      ctx.save();ctx.scale(side?1:-1,1);
      const a=.088,b=.98;
      arc(0,0,r,-1.29,-.082,'#fffefd86',1.1);
      arc(0,0,r+4,-.958,-.48,'#edffff68',1.2);
      arc(0,0,r,a,b,'#02142e73',6.3);
      arc(0,0,r,a,b,'#c3eeff3a',4.2);
      if(value>0)arc(0,0,r,b-(b-a)*value,b,color,4.3);
      arc(0,0,r+5,a,b,'#faffffe6',1.15);
      for(let i=0;i<=10;i++){
        const t=a+(b-a)*i/10,u=r+6;
        path([u*cos(t),u*sin(t),(u+(i%5?3:6))*cos(t),(u+(i%5?3:6))*sin(t)],'#eef8ffc8',1.1);
      }
      path([r-1,-5,r+5,0,r-1,5],'#f5ffffca',1.3);
      path([r+9,0,r+25,0],'#e4ffff9b');
      ctx.restore();
      label(tag,(side?1:-1)*(r+18),19,color,10.4);
    }
    ctx.restore();
    ctx.save();ctx.translate(w*.026,h*.039+128);
    const tint=g.exhausted?gold:cyan;
    path([0,0,120,0,120,19,110,29,0,29],'#0919319e',1,true);
    path([0,28,0,0,120,0],'#b6e8ff80');
    label(String(round(thrust*3.6)).padStart(3,'0'),8,14,white,17.6,'left',600);
    label('km/h',46,16,'#e6f4ff',10.6,'left');
    label(g.exhausted?'回能':speed,99,14,tint,12);
    if(thrust>.1)path([0,29,min(110,thrust*2),29],tint,1.85);
    if(g.pos.y>.12||g.flight){
      label('高度  '+round(g.pos.y)+' m',3,45,white,12,'left');
    }
    ctx.restore();
  }

  function weapons(g){
    if(!wide)return;
    const bot=!g.alt&&g.pose.morph<.03,active=g.flight||bot;
    const data=active?[
      ['E',g.flight?'双炮':'机炮',g.pose.aim>.3||g.elapsed-g.rig.shotAt<.13,g.energy<5||g.fireCD>.06],
      ...(bot?[['J','连击',!!g.attack,!!g.special],['F','格挡',g.pose.block>.3,g.energy<4||!!g.special]]:[]),
      ['Shift',g.flight?'加速':'推进',g.pose.boost>.37,g.exhausted||!g.flight&&g.dashCD>.02]
    ]:[['Shift','加速',g.pose.boost>.37,g.exhausted],['Tab','机甲',false,false]];
    const close=g.rig.weight;
    ctx.save();ctx.translate(center+r+58+w*.035+close*min(216,w*.145),cy-21+close*43);
    ctx.globalAlpha=clamp(1-close*(g.special?.96:.56));
    for(let i=0;i<data.length;i++){
      const [key,title,on,cooling]=data[i];
      const a=key==='Shift'?37:31;
      ctx.save();ctx.translate(-i*i*5.5,i*39);
      const tone=on?cyan:cooling?'#bcc7d0a6':white;
      const outline=[-19,0,-10,-15,10,-15,19,0,10,15,-10,15,-19,0];
      path(outline,on?'#00c4ff85':'#06172e6e',1,true);
      path(outline,tone,1.1);
      ctx.strokeStyle=tone;ctx.lineWidth=1.5;ctx.stroke(icons[key]);
      ctx.fillStyle='#07152491';ctx.fillRect(23,-8,a-4,16);
      label(key,23+(a-4)*.5,1,tone,key==='Shift'?10.6:12);
      if(close<.71||on)label(title,25+a,1,tone,12,'left');
      if(key==='Shift'&&bot&&g.dashCD>0)path([-9,15,-9+18*(1-g.dashCD/.64),15],cyan,2);
      ctx.restore();
    }
    ctx.restore();
  }

  function rush(g){
    if(!g.dynamic||g.rig.boost<.13)return;
    const power=clamp((g.rig.boost-.13)*1.15);
    const vx=center+g.rig.strafe*w*.21,vy=cy-g.vy*3.7;
    ctx.save();
    ctx.globalAlpha=.6*power;
    for(let i=0;i<74;i++){
      const a=i*2.39996,t=(g.elapsed*(1.44+i%6*.19)+i*.619)%1;
      const x=cos(a)*w*.74,y=sin(a)*h*.77;
      const d=.49+.54*t,tail=d-power*(.035+i%7*.025);
      const fade=sin(t*PI)*(.24+.062*(i%5));
      ctx.globalAlpha=fade*power;
      path([vx+x*tail,vy+y*tail,vx+x*d,vy+y*d],i%4?'#edfaff':'#87e9ff',.72+i%3*.48);
    }
    ctx.restore();
  }

  function sights(g){
    const f=g.tracking;
    const active=!route&&f?.hp>0&&!f.retreating;
    let x=-1e4,y=-1e4,size=0;
    if(f!==previous){previous=f;snapAt=g.elapsed}
    if(active){
      viewPoint.copy(f.model.root.position);viewPoint.y+=f.scale*2.35;
      const distance=g.camera.position.distanceTo(viewPoint);
      viewPoint.project(g.camera);
      if(viewPoint.z>0&&viewPoint.z<1&&abs(viewPoint.x)<.97&&abs(viewPoint.y)<.88){
        x=center*(1+viewPoint.x);y=h*.5*(1-viewPoint.y);
        size=clamp(h*f.scale*2.18/max(distance,1),23,83);
      }
    }
    // Mark other enemies sparingly, suppressing tags inside the main bracket.
    const used=[];
    for(const foe of g.foes){
      if(foe.hp<=0||foe.retreating||foe===f||route||g.mission?.training)continue;
      dot.copy(foe.model.root.position);dot.y+=5.14*foe.scale;dot.project(g.camera);
      if(dot.z<=0||dot.z>=1||abs(dot.x)>.96||dot.y>.74||dot.y<-.53)continue;
      const px=center*(1+dot.x),py=h*.5*(1-dot.y);
      if(abs(px-x)<max(67,size*.84)&&abs(py-y)<size+42||used.some(([a,b])=>abs(a-px)<38&&abs(b-py)<25))continue;
      used.push([px,py]);
      const warn=foe.charging||foe.attack>0&&foe.attack<.49;
      ctx.save();ctx.translate(px,py);
      if(warn)label('!',0,-14,gold,16);
      const shape=[-6,-4,0,-1,6,-4,0,4,-6,-4];
      path(shape,warn?'#ffbf57':'#ff463b',1,true);path(shape,'#fff4d4',.85);
      path([-13,-7,13,-7],'#311321b3',3.4);path([-13,-7,-13+26*foe.hp/foe.maxHP,-7],'#ff7a63',1.65);
      ctx.restore();
    }
    if(route)return;
    ctx.save();
    if(x>0){
      ctx.translate(x,y);
      const closing=g.dynamic?1+.31*clamp(1-(g.elapsed-snapAt)/.21):1;
      const b=size*closing*(g.lock?.89:1.02);
      const warn=f.charging||f.attack>0&&f.attack<.49;
      const tone=warn?'#ffbf61':g.lock?'#ff513b':'#ff957e';
      for(const s of [-1,1]){
        ctx.save();ctx.scale(s,1);
        for(const sign of [-1,1]){
          const v=[b*.54,sign*b*.79,b*.83,sign*b*.55,b*.97,sign*b*.2];
          path(v,'#2407179e',4.7);path(v,tone,g.lock?2.5:1.75);
          if(g.lock)path([b*1.08,sign*b*.3,b*1.12,sign*b*.1],white,1.2);
        }
        ctx.restore();
      }
      if(wide||b>31){
        label(round(f.pos.distanceTo(g.pos))+' m',b+9,0,'#fff7e4',12.7,'left');
        if(g.lock||warn)label(warn?'来袭':'锁定',b+9,-15,warn?gold:'#ffcebf',11.5,'left');
      }
      if(g.elapsed-f.struckAt<.135){
        for(let i=0;i<4;i++){
          ctx.rotate(PI/2);path([6,6,13,13],'#2c1610a1',3.4);path([6,6,13,13],'#fff9b3',2);
        }
      }else{
        arc(0,0,4.7,0,TAU,'#1224328f',2.8);arc(0,0,4.7,0,TAU,white,1.2);
      }
    }else{
      ctx.translate(center,cy);
      arc(0,0,6,0,TAU,'#10223785',3.5);
      arc(0,0,6,0,TAU,'#eeffffdb',1.55);
      path([-14,0,-8,0],'white',1.34);path([8,0,14,0],'white',1.34);
    }
    ctx.restore();
  }
  function threats(g){
    if(route)return;
    function direction(angle,progress,hurt){
      ctx.save();ctx.translate(center,cy);ctx.rotate(g.rig.angle-angle);
      ctx.globalAlpha=clamp(progress);
      const y=-r-22;
      const marker=[-15,y,0,y-8,15,y,0,y-3,-15,y];
      path(marker,hurt?red:'#ff9d57',1,true);path(marker,'#ffebbb',1);
      if(hurt)arc(0,0,r+30,-1.74,-1.4,'#ff6f52',2.2);
      ctx.restore();
    }
    for(const foe of g.foes)if(foe.hp>0&&foe.charging){
      direction(atan2(g.pos.x-foe.pos.x,g.pos.z-foe.pos.z),1,false);
    }
    const t=g.elapsed-g.rig.threatAt;
    if(t<.67)direction(g.rig.threatYaw,1.5-t*2.2,true);
  }
  return (g,tactical=true)=>{
    layout();
    route=!!g.mission?.waypoint;
    rush(g);
    if(tactical){
      radar(g);
      if(!route&&!g.mission?.training){meters(g);weapons(g)}
    }
    ctx.save();
    if(g.special)ctx.globalAlpha=1-.79*g.rig.weight;
    sights(g);ctx.restore();threats(g);
  };
}
