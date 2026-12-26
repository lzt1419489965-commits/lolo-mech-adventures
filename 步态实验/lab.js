import * as T from 'three'
import {TwoBoneIK} from '../reference/p9/three-locomotion/src/ik/TwoBoneIK.ts'
const $=q=>document.querySelector(q),ctx=$('canvas').getContext('2d'),V=(...a)=>new T.Vector3(...a),ik=new TwoBoneIK()
const modes=[['巡行',1.6,.72,.57,1.16,.1],['战斗跑',6,1.5,.29,1.14,.16],['冲刺',10,2,.22,1.14,.21]]
let mode=0,want=0,phase=.285,x=0,speed=0,h=1.16,paused=false,slow=false,angle=0,stopping=false,time=0
const legs=[-1,1].map(side=>{
 let a=new T.Bone(),b=new T.Bone(),c=new T.Bone()
 a.add(b);b.add(c);b.position.y=-.42;c.position.y=-.859
 return {a,b,c,side,foot:0,lift:0,locked:true}
})
function choose(i){want=i;if(mode!==i)stopping=true;buttons.forEach((b,j)=>b.classList.toggle('on',i===j));$('#stop').classList.toggle('on',i<0)}
const buttons=modes.map(([n],i)=>{let b=document.createElement('button');b.textContent=n;b.onclick=()=>choose(i);$('#modes').append(b);return b})
choose(0)
const smooth=u=>u*u*(3-2*u)
function update(dt){
 const [,v,s,d,y,rise]=modes[mode]
 if(stopping||want<0){
 speed=0;time+=dt
 for(let l of legs){
 if(!l.from)l.from=[l.foot,l.lift,l.locked]
 let u=T.MathUtils.clamp((time-(l.from[2]?.16:0))/.16,0,1);if(legs.every(q=>q.from?.[2])&&l.side>0)u=T.MathUtils.clamp(time/.16,0,1)
 l.foot=T.MathUtils.lerp(l.from[0],x,smooth(u))
 l.lift=l.from[1]*(1-smooth(u))+.08*Math.sin(Math.PI*u)
 l.locked=u===1||u===0&&l.from[2]
 }
 h+=(1.16-h)*Math.min(1,dt*20)
 if(time>=.32&&want>=0){mode=want;phase=modes[mode][3]/2;stopping=false;time=0;legs.forEach(l=>{l.from=null;l.locked=true})}
 return
 }
 speed=Math.min(v,speed+dt*v*5)
 x+=speed*dt;phase+=speed*dt/(2*s)
 h=y+.016*Math.sin(4*Math.PI*(phase-d/2)+Math.PI/2)
 legs.forEach((l,i)=>{
 let p=(phase+i*.5)%1
 if(p<d){
 if(!l.locked)l.foot=l.end
 l.lift=0;l.locked=true
 }else{
 if(l.locked){l.start=l.foot;l.end=x+2*s*(1-p)+s*d;l.begin=p;l.locked=false}
 let u=(p-l.begin)/(1-l.begin)
 l.foot=T.MathUtils.clamp(T.MathUtils.lerp(l.start,l.end,smooth(u)),x-.47,x+.47);l.lift=rise*Math.sin(Math.PI*u)**2
 }
 })
}
function project(p){return [720+380*((p.z-x)*Math.cos(angle)+p.x*Math.sin(angle)),605-380*p.y+55*p.x]}
function line(a,b,w,color){ctx.beginPath();ctx.moveTo(...project(a));ctx.lineTo(...project(b));ctx.lineWidth=w;ctx.strokeStyle=color;ctx.lineCap='round';ctx.stroke()}
function dot(p,r,color){ctx.beginPath();ctx.arc(...project(p),r,0,7);ctx.fillStyle=color;ctx.fill()}
function draw(){
 ctx.clearRect(0,0,1440,720)
 for(let i=Math.floor(x*4)-18;i<x*4+18;i++)line(V(-1,0,i/4),V(1,0,i/4),i%4?2:5,'#325160')
 for(let i=-4;i<=4;i++)line(V(i/4,0,x-5),V(i/4,0,x+5),2,'#325160')
 let error=0,all=0
 for(let l of legs){
 const {a,b,c,side}=l
 a.position.set(.18*side,h+.1,x)
 const target=V(.29*side,.1+l.lift,l.foot)
 ik.solve({rootBone:a,middleBone:b,endBone:c,target,poleTarget:V(.18*side,h,x+3),hingeAxis:V(-1,0,0)})
 const A=a.position,B=b.getWorldPosition(V()),C=c.getWorldPosition(V()),col=l.locked?'#72ebc6':'#ffac62'
 all=Math.max(all,C.distanceTo(target));if(l.locked)error=Math.max(error,C.distanceTo(target))
 ctx.globalAlpha=side<0?.55:1
 for(let [p,q] of [[A,B],[B,C]]){line(p,q,56,'#06111a');line(p,q,44,'#486276');line(p,q,14,col)}
 line(C.clone().add(V(0,-.05,-.085)),C.clone().add(V(0,-.05,.14)),38,col)
 for(let p of [A,B,C]){dot(p,33,'#081722');dot(p,23,col);dot(p,12,'#233947')}
 if(l.locked)dot(V(target.x,0,target.z),8,col)
 ctx.globalAlpha=1
 }
 ctx.canvas.dataset.error=all;ctx.fillStyle='#aecbd4';ctx.font='24px monospace';ctx.fillText('IK  /  '+(angle?'OBLIQUE':'SIDE'),40,48)
 $('output').textContent='速度 '+speed.toFixed(2)+'　 ·　'+(speed? (speed/modes[mode][2]).toFixed(2)+' 步/秒':'收步 / 静止')+'　 ·　支撑端误差 '+(legs.some(l=>l.locked)?error.toFixed(4):'腾空')
}
function advance(t){while(t>1e-7){let dt=Math.min(t,1/240);update(dt);t-=dt}draw()}
function pause(p){paused=p;$('#pause').textContent=p?'继续':'暂停'}
$('#stop').onclick=()=>choose(-1)
$('#slow').onclick=e=>e.target.classList.toggle('on',slow=!slow)
$('#view').onclick=e=>{angle=angle?0:.68;e.target.classList.toggle('on',!!angle);draw()}
$('#pause').onclick=()=>pause(!paused)
$('#step').onclick=()=>{pause(true);advance(.04)}
onkeydown=e=>{if(['Space','ArrowRight'].includes(e.code)){e.preventDefault();e.code==='Space'?pause(!paused):$('#step').click()}}
let last=performance.now()
function frame(t){if(!paused)advance(Math.min(.08,(t-last)/1000)*(slow?.25:1));last=t;requestAnimationFrame(frame)}
requestAnimationFrame(frame)


