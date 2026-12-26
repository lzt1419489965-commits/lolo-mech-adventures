import * as T from 'three';
import {createDesert} from './desert.js';
import {createFX} from './fx.js';
import {createSounds} from './sounds.js';
import {makeModel,rest,roster} from './roster.js';
import {Battle} from './battle.js';
import portraits from './portraits.json';
const $=id=>document.getElementById(id), canvas=$('world');
const {PI,sin,cos,max,min}=Math,clamp=T.MathUtils.clamp;
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,innerWidth/innerHeight,.12,1400);
const sound=createSounds(),field=createDesert(scene,renderer),fx=createFX(scene);
const game=new Battle(scene,camera,field,fx,sound,notice,finish);
const models=[],down=new Set(),modal=$('overlay'),stage=new T.Group();
const light=new T.DirectionalLight(0xfffbef,1.66);
light.position.set(-4.6,7.5,6);stage.add(light);
const rim=new T.DirectionalLight(0xc3e1ff,1.23);
rim.position.set(3.7,3.9,3);stage.add(rim);
scene.add(stage);
const top=.54;
function platform(){
 // A veiled, distant horizon keeps the silhouette clear on the selection turntable.
 const sky=new T.Mesh(new T.PlaneGeometry(120,24),new T.ShaderMaterial({
  transparent:true,depthWrite:false,vertexShader:`
   varying vec3 wp;
   void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}
  `,fragmentShader:`
   varying vec3 wp;
   void main(){
    float h=wp.y, x=wp.x;
    float haze=smoothstep(.4,3.6,h);
    float ridge=3.1+.12*sin(2.8*x)+.21*sin(1.5*x)+.064*sin(6.42*x)+.043*sin(14.*x)+.022*sin(40.*x);
    vec3 sand=mix(vec3(.2,.085,.046),vec3(.57,.335,.155),haze);
    vec3 sky=mix(vec3(.96,.724,.38),vec3(.475,.344,.192),smoothstep(2.6,10.5,h));
    sky+=vec3(.36,.27,.15)*exp(-pow(abs(x+3.)*.194,2.)-.084*abs(h-4.));
    gl_FragColor=vec4(mix(sand,sky,smoothstep(ridge-.048,ridge+.06,h)),smoothstep(-.9,3.1,h));
    #include <colorspace_fragment>
   }
  `}));
 sky.position.set(0,10,-8);stage.add(sky);
 const ring=(r,rb,h,y,c,shine=false)=>{
  const m=new T.Mesh(new T.CylinderGeometry(r,rb,h,128),shine?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,metalness:.62,roughness:.49}));
  m.position.y=y;stage.add(m);m.receiveShadow=true;return m
 };
 ring(3.891,4.1,.29,.142,0x191921);
 ring(3.868,3.881,.061,.301,0xffb644,true);
 ring(3.798,3.912,.17,.405,0x373945);
 ring(3.74,3.77,.055,.493,0x93744c);
 ring(3.665,3.665,.036,top-.018,0x3e3b3a);
 for(let i=0;i<4;i++){
  const m=new T.Mesh(new T.RingGeometry(3.07+i*.13,3.088+i*.13,112,1,0,2*PI),new T.MeshBasicMaterial({color:i===2?0xce9a51:0x232530}));
  m.rotation.x=-PI/2;m.position.y=top+.004;stage.add(m)
 }
 const ticks=new T.InstancedMesh(new T.BoxGeometry(.029,.01,.134),new T.MeshBasicMaterial({color:0xffd278}),96);
 for(let i=0;i<96;i++){
  const a=i*PI/48;
  ticks.setMatrixAt(i,new T.Matrix4().makeRotationY(a).setPosition(sin(a)*3.56,top,cos(a)*3.56))
 }
 stage.add(ticks)
}
platform();
let state='select',filter=0,choice=1,model,spec,pre,previewAngle=0,previewZoom=1,previewAuto=true,showAlt=false;
let demoTime=-1,clock=0,drag=null,quality=1,hud=true,context='select',lastHint='',lastChain=-1,detailTimer=0,bannerTimer=0;
function resize(){
 renderer.setPixelRatio(min(quality?1.65:1,devicePixelRatio,Math.sqrt((quality?2320000:850000)/(innerWidth*innerHeight))));
 renderer.setSize(innerWidth,innerHeight,false);
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
}
resize();addEventListener('resize',resize);
function show(id,yes){$(id).hidden=!yes}
function label(id,value){if($(id).textContent!==value)$(id).textContent=value}
function entries(data){return data.map(([k,v])=>'<div><kbd>'+k+'</kbd><span>'+v+'</span></div>').join('')}
function setFilter(v){
 filter=v;
 for(const b of $('filters').children)b.classList.toggle('on',Number(b.dataset.f)===v);
 const list=roster.filter(o=>!filter||filter===(o.id<4?1:2));
 label('ncount','0'+list.length);$('roster').style.bottom=4+(9-list.length)*8.47+'vh';
 $('entries').innerHTML=list.map(o=>'<button class="entry" data-id="'+o.id+'" style="--t:#'+o.tint.toString(16).padStart(6,'0')+'"><img src="'+portraits[o.id]+'" alt=""><div><strong>'+o.name+'</strong><small>'+o.faction+'　/　'+(o.form||'机甲')+'</small></div></button>').join('');
 pick(list.some(o=>o.id===choice)?choice:list[0].id)
}
function pick(i){
 if(model)model.root.visible=false;
 choice=i;spec=roster[i];model=models[i]??=makeModel(i);pre=rest();showAlt=false;demoTime=-1;
 if(!model.root.parent)scene.add(model.root);
 model.root.visible=true;model.root.position.set(0,top+.007,0);model.root.scale.setScalar(1);
 previewAngle=PI-.246;previewZoom=1;previewAuto=true;
 for(let b of $('entries').children)b.classList.toggle('on',+b.dataset.id===choice);
 const car=choice<4;
 $('camp').style.setProperty('--camp',car?'#83d6ff':'#ff8270');
 $('camp').innerHTML='<svg viewBox="0 0 40 40"><path d="'+(car?'M1 6l14 5 5 7 5-7 14-5-4 11-10 4-5 10-5-10-10-4zM5 21l8 3 7 11 7-11 8-3-3 9-12 8L8 30zM13 4h14l-7 9z':'M0 7l13 6 7-11 7 11 13-6-5 18-15 14L5 25zm8 7 5 11 5-6zm24 0-10 5 5 6z')+'"/></svg>'+spec.faction+'阵营';
 label('name',spec.name);label('rank',spec.rank+' · '+spec.skill);label('desc',spec.desc);
 $('stats').innerHTML=[['火力',spec.atk,'#f15a34'],['机动',spec.spd,'#24bff6'],['护甲',spec.def,'#f8c347']].map(([k,n,c])=>'<div class="stat"><span>'+k+'</span><div><i style="--bar:'+c+';width:'+n+'%"></i></div><b>'+n+'</b></div>').join('');
 const controls=[['W A S D','移动'],['Shift','冲刺 / 加速'],['左键 / 右键','连击 / 格挡'],['Q',spec.skill]];
 if(spec.form)controls.push(['Tab','变形 · '+spec.form]);else controls.push(['E','机炮射击']);
 $('keys').innerHTML=entries(controls);
 $('form').disabled=!spec.form;label('form',spec.form?'预览'+spec.form:'无第二形态');
 updatePreview(0)
}
function updatePreview(dt){
 if(previewAuto)previewAngle+=.084*dt;
 pre.time=clock;pre.attack=pre.skill=pre.air=0;
 pre.morph=clamp(pre.morph+(showAlt?1:-1)*dt/(choice===1?1.28:1),0,1);
 pre.phase+=dt*6;pre.run=0;let lift=0;
 if(demoTime>=0){
  demoTime+=dt;
  if(demoTime<1.47){pre.attack=demoTime%.49/.49;pre.combo=Math.floor(demoTime/.49)}
  else if(demoTime<2.95){
   pre.skill=(demoTime-1.47)/1.48;
   lift=max(0,sin(2*PI*pre.skill))*.69
  }else demoTime=-1
 }
 model.pose(pre);
 model.root.position.y=top+.007+lift+(choice===1?pre.morph*.224:0);
 model.root.rotation.set(0,previewAngle,0,'YXZ');
 const asp=camera.aspect;
 camera.fov=34.2;camera.updateProjectionMatrix();
 const width=choice===2?28.2-pre.morph*5.5:choice===1?22.42+pre.morph*1.75:choice===4?21.26:19.1;
 const dist=max(13.04,width/asp)*previewZoom;
 const focus=2.879-.915*pre.morph;
 const direction=.123+pre.morph*.164;
 camera.position.set(0,focus+sin(direction)*dist,cos(direction)*dist);
 camera.lookAt(0,focus,0);camera.setViewOffset(innerWidth,innerHeight,innerWidth*.017,0,innerWidth,innerHeight);
 field.update(0,0,clock,100,[])
}
function toggleForm(){
 if(!spec.form)return;
 showAlt=!showAlt;demoTime=-1;previewAuto=true;previewAngle=PI-.58;
 label('form',showAlt?'返回机甲':'预览'+spec.form);sound.play('morph')
}
function previewAction(){
 if(showAlt){toggleForm();pre.morph=0}
 demoTime=0;previewAuto=false;previewAngle=PI-.31;sound.play('slash')
}
function deploy(){
 state='battle';modal.hidden=true;show('hangar',false);show('battle',true);stage.visible=false;
 camera.clearViewOffset();hud=true;down.clear();drag=null;detailTimer=bannerTimer=0;label('signal','');label('event','');
 game.start(model,spec);$('pilot').src=portraits[choice];label('heroName',spec.name);label('skillName',spec.skill);
 sound.play('deploy');lastHint='';hudUpdate(0)
}
function hangar(){
 state='select';modal.hidden=true;show('hangar',true);show('battle',false);stage.visible=true;
 down.clear();drag=null;game.clear();fx.clear();$('hurt').style.opacity=0;pick(choice)
}
function notice(str,duration=1.4,banner=false){
 label(banner?'signal':'event',str);
 if(banner)bannerTimer=duration;else detailTimer=duration
}
function hudUpdate(dt){
 const g=game;
 if((detailTimer-=dt)<=0)label('event','');
 if((bannerTimer-=dt)<=0)label('signal','');
 $('hurt').style.opacity=(g.hit/.27).toFixed(2);
 if(!hud)return;
 const boss=g.foes.find(f=>f.big&&f.hp>0);
 show('boss',!!boss);
 if(boss)$('bossHP').style.width=boss.hp/boss.maxHP*100+'%';
 const mode=g.pose.morph>0&&g.pose.morph<1?'变形中':g.vehicle?spec.form:'机甲';
 label('mode',mode+(g.flight?'　'+Math.round(g.pos.y)+' m':''));
 $('bar').style.width=(g.hp/g.maxHP*100)+'%';$('power').style.width=g.energy+'%';
 label('round','第 '+g.round+' / 3 波');label('score','击破 '+g.kills+' / 27');
 if(lastChain!==g.chain){$('chain').innerHTML=g.chain>=2?'<b>'+g.chain+'</b> 连击':'';lastChain=g.chain}
 const hint=g.flight?'jet':g.vehicle?'vehicle':spec.form?'bot':'single';
 if(lastHint!==hint){
  let data=g.flight?[['W / S','加速 / 减速'],['A / D','转向'],['空格 / X','升降'],['左键','扫射']]:g.vehicle?[['W / S','前进 / 倒车'],['A / D','转向'],['Shift','加速冲撞']]:[['WASD','移动'],['Shift','冲刺'],['空格','跳跃'],['左键','连击'],['右键','格挡'],['E','射击']];
  if(spec.form)data.push(['Tab',g.vehicle?'机甲':'变形']);
  data.push(['Esc','操作']);
  $('help').innerHTML=data.map(([key,what])=>'<span><kbd>'+key+'</kbd>'+what+'</span>').join('');
  lastHint=hint
 }
 $('skill').classList.toggle('used',g.skillCD>0||g.alt);label('cool',g.alt?'机甲限定':g.skillCD>0?g.skillCD.toFixed(1)+' s':'就绪');
 const enemy=g.target?.hp>0?g.target:g.nearest();
 show('mark',false);show('focus',false);
 if(enemy){
  const v=enemy.pos.clone();v.y+=2.4;
  const ndc=v.clone().project(camera),d=v.distanceTo(g.pos);
  const inView=Math.abs(ndc.x)<.92&&Math.abs(ndc.y)<.87&&ndc.z<1&&ndc.z>0;
  if(!inView){
   const q=v.applyMatrix4(camera.matrixWorldInverse);
   const a=Math.atan2(q.x,-q.z);
   const mark=$('mark');
   mark.style.left=50+44*Math.sin(a)+'%';mark.style.top=50-29*Math.cos(a)+'%';
   mark.innerHTML='<i style="transform:rotate('+a+'rad)">▲</i>'+Math.round(d)+' m';show('mark',true)
  }else if(g.lock){
   const el=$('focus');el.style.left=50+ndc.x*50+'%';el.style.top=50-ndc.y*50+'%';show('focus',true)
  }
 }
}
function settings(){
 $('music').hidden=!$('theme');label('music','背景音乐 '+(sound.music?'开':'关'));label('effects','战斗音效 '+(sound.effects?'开':'关'));label('quality','画质 '+(quality?'高清':'流畅'))
}
function popup(type){
 state='modal';context=type;down.clear();drag=null;modal.hidden=false;settings();
 sound.engine('off',0);$('hurt').style.opacity=0;
 const menu=type==='settings',paused=type==='pause',win=type==='win';
 const report='击破 '+game.kills+' 台　 ·　最高 '+game.best+' 连击　 ·　用时 '+Math.floor(game.elapsed)+' 秒';
 label('subTitle',menu?'机战无双':'荒漠战场　 /　'+spec.name);
 label('status',menu?'游戏设置':paused?'战斗暂停':win?'战斗胜利':'机甲受损');
 label('report',menu?($('theme')?'可切换背景音乐与战斗音效。':'可切换战斗音效。'):report);
 let tips=[['W A S D / Shift','移动 / 冲刺加速'],['空格','跳跃'],['左键或 J / 右键或 F','连击 / 格挡'],['E / Q','机炮射击 / '+spec.skill],['C','锁定或解除目标'],['右键拖动 / 滚轮','环视 / 缩放'],['H / M','隐藏界面 / 返回选人']];
 if(spec.form)tips.splice(4,0,['Tab','变形 · '+spec.form]);
 if(choice===1)tips.splice(5,0,['飞行中','空格上升，X 下降，左键扫射']);
 $('guide').innerHTML=paused?entries(tips):'';
 label('resume',menu?'返回选人':paused?'继续战斗':'再次出战');show('more',!menu);show('retry',paused)
}
function finish(win){sound.play(win?'win':'fail');popup(win?'win':'fail')}
function resume(){
 modal.hidden=true;
 if(context==='settings')state='select';
 else if(context==='pause')state='battle';
 else deploy()
}

document.addEventListener('pointerdown',()=>sound.unlock(),{capture:true});
$('filters').onclick=e=>{const b=e.target.closest('button');if(b){sound.play('select');setFilter(+b.dataset.f)}};
$('entries').onclick=e=>{let b=e.target.closest('button');if(b){sound.play('select');pick(+b.dataset.id)}};
$('start').onclick=deploy;$('demo').onclick=previewAction;$('form').onclick=toggleForm;
$('return').onclick=hangar;$('resume').onclick=resume;$('back').onclick=hangar;$('retry').onclick=deploy;
$('sound').onclick=()=>popup('settings');$('music').onclick=()=>{sound.toggleMusic();settings()};
$('effects').onclick=()=>{sound.toggleEffects();settings();sound.play('select')};
$('quality').onclick=()=>{quality=1-quality;resize();settings()};
$('full').onclick=()=>{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{})};
addEventListener('keydown',e=>{
 if(e.metaKey||e.altKey)return;
 sound.unlock();
 const k=e.code;
 if(['Tab','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter'].includes(k))e.preventDefault();
 if(e.repeat)return;
 if(state==='select'){
  if(k==='Enter')deploy();
  if(k==='Tab')toggleForm();
  if(['KeyQ','Space','KeyJ'].includes(k))previewAction();
  if(k==='ArrowUp'||k==='ArrowDown'){
   const ids=Array.from($('entries').children,b=>+b.dataset.id);
   pick(ids[(ids.indexOf(choice)+(k==='ArrowUp'?-1:1)+ids.length)%ids.length]);sound.play('select')
  }
  if(k==='ArrowLeft'||k==='ArrowRight'){previewAuto=false;previewAngle+=k==='ArrowLeft'?-.41:.41}
  if(k==='Escape')popup('settings');return
 }
 if(state==='modal'){
  if(k==='KeyM'||(k==='Escape'&&['win','fail'].includes(context)))hangar();
  else if(k==='Escape'||k==='Enter')resume();
  return
 }
 if(k==='KeyM'){hangar();return}
 if(k==='Escape'||k==='KeyP'){popup('pause');return}
 if(k==='KeyH'){hud=!hud;show('battle',hud);return}
 down.add(k);game.press(k)
});
addEventListener('keyup',e=>down.delete(e.code));
addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{
 if(state==='modal')return;
 if(state==='select'||e.button===2||e.button===1)drag={x:e.clientX,y:e.clientY,btn:e.button};
 if(state==='battle'){
  const k='Mouse'+e.button;down.add(k);game.press(k)
 }
 canvas.setPointerCapture(e.pointerId)
});
addEventListener('pointermove',e=>{
 if(!drag)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(state==='select'){
  previewAuto=false;previewAngle+=dx*.012
 }else if(state==='battle')game.look(dx,dy);
 drag.x=e.clientX;drag.y=e.clientY
});
addEventListener('pointerup',e=>{down.delete('Mouse'+e.button);if(drag?.btn===e.button)drag=null});
addEventListener('pointercancel',()=>{drag=null;down.clear()});
addEventListener('wheel',e=>{
 if(state==='modal'||e.ctrlKey)return;
 const d=clamp(e.deltaY,-125,125)*.0011;
 if(state==='select')previewZoom=clamp(previewZoom+d,.67,1.59);
 else game.zoom=clamp(game.zoom+d,.72,2.5)
},{passive:true});
addEventListener('blur',()=>{down.clear();drag=null;if(state==='battle')popup('pause')});
document.addEventListener('visibilitychange',()=>sound.pause(document.hidden));
let prev=performance.now();
function draw(dt){
 clock+=dt;
 if(state==='select')updatePreview(dt);
 if(state==='battle'){
  let time=dt;
  while(time>.000001&&state==='battle'){
   const tick=min(time,1/60);game.update(tick,down);fx.update(tick);time-=tick
  }
  field.update(game.pos.x,game.pos.z,clock,game.pos.y,game.foes.map(e=>e.pos));
  hudUpdate(dt)
 }
 renderer.render(scene,camera)
}
function loop(t){
 let dt=clamp((t-prev)*.001,.00001,.095);prev=t;
 if(!document.hidden)draw(dt);
 requestAnimationFrame(loop)
}
setFilter(0);
show('hangar',true);draw(0);show('loading',false);
if(typeof __CHECK__!=='undefined'&&__CHECK__){
 window.gameTest={game,draw,renderer,clock:()=>clock,state:()=>state};
}else requestAnimationFrame(loop);
