import * as T from 'three';
import {createDesert} from './desert.js';
import {createFX} from './fx.js';
import {createSounds} from './sounds.js';
import {makeModel,rest,roster} from './roster.js';
import {Battle} from './battle.js';
import {toggleCamera} from './combat-motion.js';
import {createGrowthUI,showGrowthReport} from './growth-ui.js';
import {createFlightDisplay} from './flight-display.js';
import {createVelocityPass} from './velocity-pass.js';
import {createStoryUI} from './story-ui.js';
import {chapters, completedChapters, recordClear, finaleImages} from './campaign.js';
import {createPromiseScene} from './promise.js';
import {createWingman} from './wingman.js';
import portraits from './portraits.json';
import {createScanner} from './scan-view.js';
import {readout,showInstruments} from './instruments.js';
const $=id=>document.getElementById(id), canvas=$('world');
const {PI,sin,cos,max,min}=Math,clamp=T.MathUtils.clamp;
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,innerWidth/innerHeight,.12,1400);
const sound=createSounds(),field=createDesert(scene,renderer),fx=createFX(scene);
const game=new Battle(scene,camera,field,fx,sound,notice,finish);
const paintGrowth=createGrowthUI();
const paintFlight=createFlightDisplay();
const updateVelocity=createVelocityPass(scene);
const wingman=createWingman(game);
const story=createStoryUI({
 chapters,
 onBack:hangar,
 onExit:openCampaign,
 onDeploy:startChapter,
 onSelect:()=>sound.play('select')
});
const finale=createPromiseScene({
 images:finaleImages,
 onBack:()=>openCampaign(chapterIndex),
 onWin:()=>{
  saved=recordClear(chapterIndex);
  sound.play('win');showAftermath();
 }
});
const models=[],down=new Set(),modal=$('overlay');
const scanner=createScanner(renderer,scene.environment);
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
let scanning=true,showManual=false;
const dialKey='mech-king.display';
// Free battles use the pursuit sight. Story chapters open with the episode
// instruments until the player chooses a display explicitly with V.
let dialChoice=null;
try{const saved=localStorage.getItem(dialKey);if(saved==='episode'||saved==='tactical')dialChoice=saved==='tactical'}catch{}
// The episode comparison links to a one-visit preview. Only an explicit
// choice in settings or the V key changes the player's saved preference.
if(location.hash==='#episode')dialChoice=false;
let tactical=dialChoice??true;
function setDials(value,save=false){
 tactical=value;
 $('battle').classList.toggle('tactical',tactical);
 $('episodeHud').setAttribute('aria-pressed',String(!tactical));
 $('tacticalHud').setAttribute('aria-pressed',String(tactical));
 if(save){
  dialChoice=tactical;
  try{localStorage.setItem(dialKey,tactical?'tactical':'episode')}catch{}
  if(state==='battle'||(state==='modal'&&context==='pause'))paintFlight(game,tactical);
 }
}
setDials(tactical);
let helpUntil=0;
$('information').innerHTML=readout('INFORMATION');
function switchAppearance(){
 scanning=!scanning;
 $('hangar').classList.toggle('scanning',scanning);
 $('appearance').setAttribute('aria-pressed',String(scanning));
 $('appearance').querySelector('span').textContent=scanning?'查看实体':'查看扫描';
 sound.play('select')
}
function switchManual(value){
 showManual=value;
 show('moves',value);show('stats',!value);
 $('manual').setAttribute('aria-pressed',String(value));
 $('manual').querySelector('span').textContent=value?'战士资料':'战斗操作';
 $('manual').title=(value?'战士资料':'战斗操作')+'（I）';
 $('manual').setAttribute('aria-label',value?'战士资料':'战斗操作')
}
let state='select',filter=0,choice=1,model,spec,pre,previewAngle=0,previewZoom=1,previewAuto=true,showAlt=false;
let demoTime=-1,clock=0,drag=null,quality=1,hud=true,context='select',lastHint='',lastChain=-1,detailTimer=0,bannerTimer=0;
let chapter=null,chapterIndex=0,hangarChoice=choice,radioIndex=0,radioUntil=0,saved=true;
function resize(){
 renderer.setPixelRatio(min(quality?1.65:1,devicePixelRatio,Math.sqrt((quality?2320000:850000)/(innerWidth*innerHeight))));
 renderer.setSize(innerWidth,innerHeight,false);scanner.resize();
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
}
resize();addEventListener('resize',resize);
function show(id,yes){$(id).hidden=!yes}
function label(id,value){if($(id).textContent!==value)$(id).textContent=value}
function entries(data){return data.map(([k,v])=>'<div><kbd>'+k+'</kbd><span>'+v+'</span></div>').join('')}
function setFilter(v){
 filter=v;
 for(const b of $('filters').children){
  const active=Number(b.dataset.f)===v;
  b.classList.toggle('on',active);b.setAttribute('aria-pressed',String(active))
 }
 const list=roster.filter(o=>!filter||filter===(o.id<4?1:2));
 $('entries').style.setProperty('--units',list.length);
 $('entries').innerHTML=list.map(o=>'<button class="entry" data-id="'+o.id+'" title="'+o.name+' · '+o.faction+' · '+(o.form||'机甲')+'" style="--t:#'+o.tint.toString(16).padStart(6,'0')+'"><img src="'+portraits[o.id]+'" alt=""><strong>'+o.name+'</strong></button>').join('');
 pick(list.some(o=>o.id===choice)?choice:list[0].id)
}
function stepUnit(direction){
 const ids=Array.from($('entries').children,b=>+b.dataset.id);
 pick(ids[(ids.indexOf(choice)+direction+ids.length)%ids.length]);sound.play('select')
}
function pick(i){
 if(model)model.root.visible=false;
 choice=i;spec=roster[i];model=models[i]??=makeModel(i);pre=rest();showAlt=false;demoTime=-1;
 model.root.visible=true;model.root.position.set(0,0,0);model.root.scale.setScalar(1);
 previewAngle=PI-.36;previewZoom=1;previewAuto=true;
 for(const b of $('entries').children){
  const active=+b.dataset.id===choice;
  b.classList.toggle('on',active);b.setAttribute('aria-pressed',String(active));
  if(active&&state==='select')b.scrollIntoView({block:'nearest',inline:'nearest'})
 }
 const faction=choice<4?1:2;
 $('camp').dataset.side=faction;
 $('camp').replaceChildren($('filters').children[faction].querySelector('svg').cloneNode(true),spec.faction);
 label('name',spec.name);label('rank',spec.rank);label('moveTitle',spec.skill);label('desc',spec.desc);
 showInstruments($('stats'),spec);
 const controls=[['W A S D','移动'],['Shift','冲刺 / 加速'],['左键 / 右键','连击 / 格挡'],['Q',spec.skill]];
 if(spec.form)controls.push(['Tab','变形 · '+spec.form]);else controls.push(['E','机炮射击']);
 $('keys').innerHTML=entries(controls);
 $('form').disabled=!spec.form;label('form',spec.form?'预览'+spec.form:'无第二形态');
 updatePreview(0)
}
function updatePreview(dt){
 if(previewAuto&&!reduceMotion.matches)previewAngle+=.146*dt;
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
 model.root.position.y=lift;
 model.root.rotation.set(0,previewAngle,0,'YXZ');
 return lift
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
function showStoryProgress(){
 const passed=completedChapters();
 label('storyProgress',passed===chapters.length?'全章通关':passed?'继续第 '+(passed+1)+' 章':'第 1 章 · '+chapters[0].title);
}
function storyScreen(){
 if(state==='select')hangarChoice=choice;
 finale.hide();
 state='story';down.clear();drag=null;modal.hidden=true;
 show('hangar',false);show('battle',false);$('hurt').style.opacity=0;
 game.clear();wingman.clear();sound.setCinematic(true);
}
function openCampaign(index=min(completedChapters(),chapters.length-1)){
 storyScreen();chapter=null;
 story.open(index,completedChapters(),saved);
}
function startChapter(index){
 if(index>completedChapters())return openCampaign();
 chapterIndex=index;chapter=chapters[index];
 if(chapter.id==='promise'){
  state='promise';
  finale.open();
  return;
 }
 pick(chapter.pilot);
 deploy();
}
function leaveBattle(){
 if(chapter)openCampaign(chapterIndex);
 else hangar();
}
function showAftermath(){
 const next=min(chapterIndex+1,chapters.length-1);
 storyScreen();
 story.play(chapterIndex,'outro',()=>openCampaign(next));
}
// Keep the episode's entry plaque on the grid until the GPU has drawn the
// first landscape. Shader compilation can take longer than the animation.
let entryId=0,entryPending=false;
function revealBattle(){
 entryPending=false;
 const ticket=entryId,gl=renderer.getContext(),start=performance.now();
 const fence=gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
 function reveal(){
  if(fence&&ticket===entryId&&state==='battle'&&performance.now()-start<2500&&
     gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED){
   requestAnimationFrame(reveal);return
  }
  if(fence)gl.deleteSync(fence);
  if(ticket!==entryId)return;
  $('battle').classList.remove('entering');
  if(state==='battle'&&!reduceMotion.matches)$('entryFlash').animate?.([
   {opacity:1,scale:1.06},{opacity:1,scale:1,offset:.47},{opacity:0,scale:.94}
  ],{duration:480,easing:'ease-out'})
 }
 requestAnimationFrame(reveal)
}
function deploy(){
 story.hide();sound.setCinematic(false);
 state='battle';modal.hidden=true;show('hangar',false);show('battle',true);
 if(model.root.parent!==scene)scene.add(model.root);
 camera.clearViewOffset();hud=true;down.clear();drag=null;detailTimer=bannerTimer=0;label('signal','');label('event','');
 radioIndex=0;radioUntil=0;lastChain=-1;
 show('radio',false);show('assist',chapter?.support!=null);
 $('battle').classList.toggle('story-battle',!!chapter);
 setDials(dialChoice??!chapter);
 $('return').innerHTML=(chapter?'章节':'选人')+' <kbd>M</kbd>';
 field.lighting(chapter?chapter.sky:'arena');
 game.start(model,spec,chapter?.mission);
 wingman.start(chapter?.support);
 if(chapter?.support!=null)label('partner',roster[chapter.support].name+'援护');
 $('pilot').src=portraits[choice];label('heroName',spec.name);
 $('skill').querySelector('kbd').textContent=chapter?.lockSkill?'J':'Q';
 label('skillName',chapter?.lockSkill?'长刀连击':spec.skill);
 entryId++;
 entryPending=!(typeof __CHECK__!=='undefined'&&__CHECK__);
 $('entryFlash').getAnimations().forEach(a=>a.cancel());
 $('battle').classList.toggle('entering',entryPending);
 sound.play('deploy');lastHint='';hudUpdate(0)
}
function hangar(){
 const returnFromStory=state==='story'||chapter;
 chapter=null;story.hide();wingman.clear();sound.setCinematic(false);field.lighting();
 state='select';modal.hidden=true;show('hangar',true);show('battle',false);scanner.resize();
 down.clear();drag=null;game.clear();fx.clear();$('hurt').style.opacity=0;
 pick(returnFromStory?hangarChoice:choice);showStoryProgress()
}
function notice(str,duration=1.4,banner=false){
 if(banner){
  const skill=spec&&str===spec.skill;
  $('signal').classList.toggle('technique',!!skill);
  $('signal').style.setProperty('--flare',skill?'#'+spec.tint.toString(16).padStart(6,'0'):'#71c6ff');
 }
 label(banner?'signal':'event',str);
 if(banner)bannerTimer=duration;else detailTimer=duration
}
function hudUpdate(dt){
 const g=game;
 if((detailTimer-=dt)<=0)label('event','');
 if((bannerTimer-=dt)<=0)label('signal','');
 if(state!=='battle')return;
 if(!hud)return;
 $('hurt').style.opacity=(g.hit/.27).toFixed(2);
 const boss=g.foes.find(f=>f.big&&f.hp>0);
 paintFlight(g,tactical);paintGrowth(g,boss);
 show('boss',!!boss);
 if(boss){
  label('bossName',g.mission?.bossName??roster[boss.model.kind].name);
  $('bossHP').style.width=boss.hp/boss.maxHP*100+'%';
 }
 const mode=g.pose.morph>0&&g.pose.morph<1?'变形中':g.vehicle?spec.form:'机甲';
 label('mode',mode+(g.flight?'　'+Math.round(g.pos.y)+' m':''));
 const hp=Math.max(0,g.hp/g.maxHP),en=Math.max(0,g.energy);
 $('bar').style.width=hp*100+'%';$('power').style.width=en+'%';
 label('hpValue',Math.ceil(g.hp)+'/'+Math.ceil(g.maxHP));label('enValue',Math.ceil(en)+'/100');
 $('hero').classList.toggle('danger',hp<.25);
 label('round',g.mission?.objective??'第 '+g.round+' / 3 波');
 label('score',g.mission?.progress??'击破 '+g.kills+' / 27');
 if(chapter){
  const cue=chapter.radio?.[radioIndex];
  if(cue&&g.elapsed>=cue[0]){
   label('speaker',cue[1]);label('callout',cue[2]);
   radioUntil=g.elapsed+3.4;radioIndex++;
  }
  show('radio',g.elapsed<radioUntil);
  if(chapter.support!=null){
   const cd=wingman.cooldown;
   $('assist').classList.toggle('used',cd>0);label('assistTime',cd>0?cd.toFixed(1)+' s':'就绪');
  }
 }
 if(lastChain!==g.chain){$('chain').innerHTML=g.chain>=2?'<b>'+g.chain+'</b> 连击':'';lastChain=g.chain}
 const hint=g.flight?'jet':g.vehicle?'vehicle':spec.form?'bot':'single';
 if(lastHint!==hint){
  let data=g.flight?[['W / S','变速'],['A / D','转向'],['空格 / X','升降'],['左键','扫射']]:
   g.vehicle?[['W / S','前进 / 倒车'],['A / D','转向'],['Shift','冲撞']]:
   [['WASD','移动'],['Shift','冲刺'],['空格',g.mission?.waypoint?'跳跃':'按住升空']];
  if(spec.form)data.push(['Tab',g.vehicle?'机甲':'变形']);
  if(g.vehicle&&g.mission?.waypoint)data.push(['C',g.flight?'校准航向':'对准光门']);
  else if(!g.vehicle||g.flight)data.push(['C','锁定']);
  $('help').innerHTML=data.map(([key,what])=>'<span><kbd>'+key+'</kbd>'+what+'</span>').join('');
  lastHint=hint;helpUntil=g.elapsed+5
 }
 $('help').classList.toggle('quiet',g.elapsed>=helpUntil||!!g.special||g.chain>=2);
 $('skill').classList.toggle('used',g.skillCD>0||g.alt);label('cool',g.alt?'机甲限定':chapter?.lockSkill?'按住':g.skillCD>0?g.skillCD.toFixed(1)+' s':'就绪');
 $('skill').style.setProperty('--ready',(g.alt||chapter?.lockSkill?100:100*(1-g.skillCD/6.5)).toFixed(2)+'%');
 const route=g.mission?.waypoint;
 const enemy=g.tracking?.hp>0?g.tracking:g.nearest();
 show('mark',false);show('focus',false);
 $('mark').classList.toggle('route',!!route);
 if(route||enemy){
  const v=(route??enemy.pos).clone();v.y+=route?(g.mission.flight?-4.6:9.4):2.4;
  const ndc=v.clone().project(camera),d=v.distanceTo(g.pos);
  const inView=Math.abs(ndc.x)<.92&&Math.abs(ndc.y)<.87&&ndc.z<1&&ndc.z>0;
  if(route&&inView){
   const mark=$('mark');
   mark.style.left=50+ndc.x*50+'%';mark.style.top=50-ndc.y*50+'%';
   label('mark',Math.ceil(route.distanceTo(g.pos))+' m');show('mark',true);
  }else if(!inView){
   const q=v.applyMatrix4(camera.matrixWorldInverse);
   const a=Math.atan2(q.x,-q.z);
   const mark=$('mark');
   mark.style.left=50+44*Math.sin(a)+'%';mark.style.top=50-29*Math.cos(a)+'%';
   mark.innerHTML='<i style="transform:rotate('+a+'rad)">▲</i>'+Math.round(route?route.distanceTo(g.pos):d)+' m';show('mark',true)
  }
 }
}
function settings(){
 label('cameraMode',game.dynamic?'镜头 动感':'镜头 平稳');
 $('cameraMode').setAttribute('aria-pressed',String(game.dynamic));
 $('music').setAttribute('aria-pressed',String(sound.music));
 $('effects').setAttribute('aria-pressed',String(sound.effects));
 $('quality').setAttribute('aria-pressed',String(Boolean(quality)));
 label('music','原片音乐 '+(sound.music?'开':'关'));label('effects','战斗音效 '+(sound.effects?'开':'关'));label('quality','画质 '+(quality?'高清':'流畅'))
}
function popup(type){
 state='modal';context=type;down.clear();drag=null;modal.hidden=false;settings();
 sound.engine('off',0);$('hurt').style.opacity=0;
 const menu=type==='settings',paused=type==='pause',win=type==='win';
 show('hudMode',menu||paused);
 showGrowthReport(game,type);
 let result='击破 '+game.kills+' 台　 ·　最高 '+game.best+' 连击';
 if(win&&game.mission?.type==='duel')result=game.mission.victory+'　 ·　最高 '+game.best+' 连击';
 if(win&&game.mission?.type==='escape')result=game.mission.progress;
 if(win&&game.mission?.type==='defend')result='城门剩余耐久 '+game.mission.durability+'%　 ·　击破 '+game.kills+' 台';
 const report=result+'　 ·　用时 '+Math.floor(game.elapsed)+' 秒'+(chapter&&win&&!saved?'　进度仅在本次游戏有效':'');
 const finalChapter=chapterIndex===chapters.length-1;
 const title=chapter?'第 '+(chapterIndex+1)+' 章 · '+chapter.title:'荒漠战场';
 const won=chapter?(finalChapter?'全章通关':'本章完成'):'战斗胜利';
 label('subTitle',menu?'洛洛历险记机战王':title+'　 /　'+spec.name);
 label('status',menu?'游戏设置':paused?'战斗暂停':win?won:game.mission?.failure||'机甲受损');
 $('status').classList.toggle('victory',win);
 const summary=chapter&&paused?chapter.objective:report;
 label('report',menu?'原片音乐取自演示视频，包含视频中的音效。':summary);
 let tips=[['W A S D / Shift','移动 / 冲刺加速'],['空格 / X',game.mission?.waypoint?'跳跃':'跳跃，长按升空 / 下降'],['左键或 J / 右键或 F','连击 / 格挡'],['E / Q','机炮射击 / '+spec.skill],['C','锁定或解除目标'],['右键拖动 / 滚轮','环视 / 缩放'],['V / H / M','切换仪表 / 隐藏 / 选人']];
 if(spec.form)tips.splice(4,0,['Tab','变形 · '+spec.form]);
 if(choice===1)tips.splice(5,0,['飞行中','空格上升，X 下降，左键扫射']);
 if(chapter){
  tips[tips.length-1]=['V / H / M','切换仪表 / 隐藏 / 章节'];
  if(chapter.lockSkill)tips[3]=['E','机炮射击'];
  if(game.mission.waypoint)tips.splice(choice===1?6:5,1,['C',choice===1?'校准航向和高度':'车形对准光门']);
  if(chapter.support!=null)tips.push(['R',roster[chapter.support].name+'援护']);
 }
 $('guide').innerHTML=paused?entries(tips):'';
 label('resume',menu?'返回选人':paused?'继续战斗':chapter&&win?'观看战后剧情':'再次出战');
 label('back',chapter?'返回章节':'返回选人');
 show('more',!menu);show('retry',paused)
}
function finish(win){
 if(win&&chapter)saved=recordClear(chapterIndex);
 sound.play(win?'win':'fail');popup(win?'win':'fail')
}
function resume(){
 modal.hidden=true;
 if(context==='settings')state='select';
 else if(context==='pause')state='battle';
 else if(chapter&&context==='win')showAftermath();
 else deploy()
}

document.addEventListener('pointerdown',()=>sound.unlock(),{capture:true});
$('filters').onclick=e=>{const b=e.target.closest('button');if(b){sound.play('select');setFilter(+b.dataset.f)}};
$('entries').onclick=e=>{let b=e.target.closest('button');if(b){sound.play('select');pick(+b.dataset.id)}};
$('start').onclick=deploy;$('demo').onclick=previewAction;$('form').onclick=toggleForm;
$('appearance').onclick=switchAppearance;$('manual').onclick=()=>switchManual(!showManual);
$('prevUnit').onclick=()=>stepUnit(-1);$('nextUnit').onclick=()=>stepUnit(1);
$('pause').onclick=()=>popup('pause');
$('campaign').onclick=()=>openCampaign();
$('return').onclick=leaveBattle;$('resume').onclick=resume;$('back').onclick=leaveBattle;$('retry').onclick=deploy;
$('sound').onclick=()=>popup('settings');$('music').onclick=()=>{sound.toggleMusic();settings()};
$('effects').onclick=()=>{sound.toggleEffects();settings();sound.play('select')};
$('quality').onclick=()=>{quality=1-quality;resize();settings()};
$('cameraMode').onclick=()=>{toggleCamera(game);settings()};
$('episodeHud').onclick=()=>setDials(false,true);
$('tacticalHud').onclick=()=>setDials(true,true);
$('full').onclick=()=>{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{})};
document.addEventListener('fullscreenchange',()=>{
 const desc=document.fullscreenElement?'退出全屏':'全屏';
 $('full').title=desc;$('full').setAttribute('aria-label',desc)
});
addEventListener('keydown',e=>{
 if(e.metaKey||e.altKey)return;
 sound.unlock();
 if(state==='story')return story.keydown(e);
 if(state==='promise')return finale.keydown(e);
 const k=e.code;
 if(['Tab','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter'].includes(k))e.preventDefault();
 if(e.repeat)return;
 if(state==='select'){
  if(k==='KeyG'||k==='Enter'&&document.activeElement===$('campaign')){openCampaign();return}
  if(k==='Enter')deploy();
  if(k==='Tab')toggleForm();
  if(['KeyQ','Space','KeyJ'].includes(k))previewAction();
  if(k==='ArrowUp'||k==='ArrowDown')stepUnit(k==='ArrowUp'?-1:1);
  if(k==='KeyV')switchAppearance();
  if(k==='KeyI')switchManual(!showManual);
  if(k==='Escape'&&showManual){switchManual(false);return}
  if(k==='ArrowLeft'||k==='ArrowRight'){previewAuto=false;previewAngle+=k==='ArrowLeft'?-.41:.41}
  if(k==='Escape')popup('settings');return
 }
 if(state==='modal'){
  if(k==='KeyV'&&!$('hudMode').hidden){setDials(!tactical,true);return}
  if(k==='KeyM'||(k==='Escape'&&['win','fail'].includes(context)))leaveBattle();
  else if(k==='Escape'||k==='Enter')resume();
  return
 }
 if(k==='KeyM'){leaveBattle();return}
 if(k==='KeyV'){setDials(!tactical,true);return}
 if(k==='Escape'||k==='KeyP'){popup('pause');return}
 if(k==='KeyH'){hud=!hud;show('battle',hud);if(hud)helpUntil=game.elapsed+5;else $('hurt').style.opacity=0;return}
 if(k==='KeyQ'&&chapter?.lockSkill){notice('按住 J 挥刀连击，第三章解锁雷霆半月斩',2);return}
 if(k==='KeyR'&&chapter?.support!=null){wingman.call();return}
 down.add(k);game.press(k)
});
addEventListener('keyup',e=>down.delete(e.code));
addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{
 if(state!=='select'&&state!=='battle')return;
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
 if((state!=='select'&&state!=='battle')||e.ctrlKey)return;
 if(state==='select'&&e.target.closest('#entries')){
  const list=$('entries');
  if(list.scrollWidth>list.clientWidth){
   if(Math.abs(e.deltaX)<Math.abs(e.deltaY))list.scrollLeft+=e.deltaY;
   return
  }
 }
 if(state==='select'&&e.target.closest('#moves'))return;
 const d=clamp(e.deltaY,-125,125)*.0011;
 if(state==='select')previewZoom=clamp(previewZoom+d,.67,1.59);
 else game.zoom=clamp(game.zoom+d,.72,2.5)
},{passive:true});
addEventListener('blur',()=>{down.clear();drag=null;if(state==='battle')popup('pause')});
document.addEventListener('visibilitychange',()=>sound.pause(document.hidden));
let prev=performance.now();
function draw(dt){
 if(state==='story'||state==='promise')return;
 clock+=dt;
 if(state==='select'||(state==='modal'&&context==='settings')){
  const lift=updatePreview(state==='select'?dt:0);
  scanner.draw({model,id:choice,zoom:previewZoom,clock:reduceMotion.matches?0:clock,morph:pre.morph,lift,scanning});
  return
 }
 if(state==='battle'){
  let time=dt;
  while(time>.000001&&state==='battle'){
   const tick=min(time,1/60);
   game.update(tick,down);
   if(!game.done&&game.frameStep>0)wingman.update(game.frameStep);
   fx.update(game.frameStep);time-=tick
  }
  field.update(game.pos.x,game.pos.z,clock,game.pos.y,game.foes.map(e=>e.pos));
  hudUpdate(dt)
 }
 updateVelocity(game,quality&&state==='battle');
 renderer.render(scene,camera);
 if(entryPending)revealBattle()
}
function loop(t){
 let dt=clamp((t-prev)*.001,.00001,.095);prev=t;
 if(!document.hidden)draw(dt);
 requestAnimationFrame(loop)
}
setFilter(0);showStoryProgress();
show('hangar',true);draw(0);show('loading',false);
if(typeof __CHECK__!=='undefined'&&__CHECK__){
 window.gameTest={game,draw,renderer,clock:()=>clock,state:()=>state};
}else requestAnimationFrame(loop);
