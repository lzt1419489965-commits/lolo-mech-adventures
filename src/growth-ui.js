import {Vector3} from 'three';
import {levelName, LEVEL_CAP, EXP_STEP} from './levels.js';
import {roster} from './roster.js';

const $=id=>document.getElementById(id);
const update=(node,value)=>{if(node.textContent!==value)node.textContent=value};
const otherNames={9:'青铁兽',10:'紫豹兽',11:'黑豹兽'};
const position=new Vector3();
const {min,max,abs,round}=Math;

export function showGrowthReport(game,type){
  const report=$('growthReport');
  const run=game.growth;
  if(type==='settings'||!run){report.hidden=true;return}
  report.hidden=false;
  const {start,rank,earned,defeatedXP,victoryXP}=run;
  const changed=rank.level>start.level;
  const lead=changed?levelName(start.level)+' → '+levelName(rank.level):levelName(rank.level);
  const gain=earned?'本场经验 +'+earned:start.maxed?'已满级':'本场经验 +0';
  const progress=rank.maxed?'最高等级 '+LEVEL_CAP:rank.xp+' / '+EXP_STEP;
  const upgrade=changed?'火力 +'+(rank.attack-start.attack)+'　护甲 +'+(rank.defense-start.defense)+'　生命上限 +'+(rank.maxHP-start.maxHP):
    '火力 '+rank.attack+'　护甲 '+rank.defense+'　生命上限 '+rank.maxHP;
  const hint=rank.maxed?'':type==='pause'?'每 100 经验升一级，火力 +3、护甲 +2，能量恢复加快。':
    (victoryXP?'击退敌军 +'+defeatedXP+'　胜利 +'+victoryXP+'　·　':'')+'距下一级还差 '+(EXP_STEP-rank.xp)+' 经验';
  const saving=rank.temporary?'当前浏览器无法写入存档，进度仅本页有效。':'';
  report.classList.toggle('upgraded',changed);
  report.innerHTML='<div><b>'+lead+'</b><span>'+gain+'</span></div>'+
    '<div class="resultLine"><span>EXP</span><i><em style="width:'+rank.xp+'%"></em></i><strong>'+progress+'</strong></div>'+
    '<small>'+upgrade+'</small>'+(hint?'<small>'+hint+'</small>':'')+
    (saving?'<small class="unsaved">'+saving+'</small>':'');
}

function place(el,point,camera,xPad=.94) {
  position.copy(point).project(camera);
  if(position.z>1||position.z<0||abs(position.x)>xPad||position.y>.78||position.y<-.68)return false;
  el.style.left=(50+50*position.x).toFixed(2)+'%';
  el.style.top=(50-50*position.y).toFixed(2)+'%';
  return true;
}

// Only the locked enemy (or the closest visible threat) carries a nameplate.
// Reuse a few labels even when one strike hits a whole wave.
export function createGrowthUI() {
  const layer=$('strikeLabels'),plate=$('enemyPlate'),notice=$('rankNotice');
  const labels=Array.from({length:6},()=>{
    const label=document.createElement('b');
    label.className='impactNumber';
    layer.append(label);label.hidden=true;
    return label;
  });
  const point=new Vector3();
  function paintThreat(g){
    plate.hidden=true;
    if(g.mission?.training||g.mission?.waypoint)return;
    const enemy=g.tracking;
    if(!enemy||enemy.hp<=0||enemy.big||enemy.retreating)return;
    point.copy(enemy.model.root.position);point.y+=4.97*enemy.scale;
    if(!place(plate,point,g.camera,.86))return;
    const kind=enemy.model.kind;
    const danger=enemy.charging||enemy.attack>0&&enemy.attack<.49;
    const label=roster[kind]?.name??otherNames[kind]??'敌军';
    update(plate.querySelector('b'),label);
    update(plate.querySelector('span'),levelName(enemy.rank.level));
    plate.style.setProperty('--left',max(0,enemy.hp*100/ enemy.maxHP).toFixed(2)+'%');
    plate.classList.toggle('locked',enemy===g.target);
    plate.classList.toggle('danger',danger);
    plate.hidden=false;
  }
  function paintDamage(g){
    let n=0;
    const occupied=[];
    const events=g.rig.events;
    for(let i=events.length-1;i>=0;i--){
      const e=events[i],age=g.elapsed-e.at;
      if(age>.67){events.splice(i,1);continue}
      if(n===labels.length)continue;
      const el=labels[n];
      point.copy(e.pos);
      point.y+=.94+min(1,age*2.4)*1.38;
      const side=(e.foe.k%2?1:-1)*(1.1+age*.82);
      point.x+=Math.cos(g.rig.angle)*side;point.z-=Math.sin(g.rig.angle)*side;
      if(!place(el,point,g.camera))continue;
      if(occupied.some(([x,y])=>abs(x-position.x)<.072&&abs(y-position.y)<.082))continue;
      occupied.push([position.x,position.y]);
      el.hidden=false;
      el.style.opacity=String(min(1,(.67-age)*5.1));
      el.style.transform='translate(-50%,-50%) scale('+(1+max(0,.17-age)*1.2).toFixed(2)+')';
      el.classList.toggle('heavy',e.heavy);
      el.classList.toggle('ko',e.kill);
      update(el,String(max(1,round(e.amount))));
      n++;
    }
    for(;n<labels.length;n++)labels[n].hidden=true;
  }

  return function paint(g,boss) {
    const run=g.growth,{rank}=run;
    update($('heroLevel'),levelName(rank.level));
    $('heroLevel').classList.toggle('super',rank.maxed);
    update($('xpValue'),rank.maxed?'MAX':rank.xp+'/'+EXP_STEP);
    $('xpBar').style.width=rank.xp+'%';
    if(boss)update($('bossRank'),levelName(boss.rank.level));
    const upgrade=g.elapsed-run.lastUpgrade<2.28;
    const xp=run.streamXP>0&&g.elapsed-run.lastAward<1.36;
    const blocked=g.elapsed-g.rig.guardAt<.61;
    notice.hidden=!(upgrade||xp||blocked);
    if(!notice.hidden){
      notice.classList.toggle('upgraded',upgrade);
      const title=upgrade?'等级提升　'+levelName(run.fromLevel)+' → '+levelName(rank.level):xp?'经验 +'+run.streamXP:'格挡成功';
      const plus=rank.level-run.fromLevel;
      const more=upgrade?'火力 +'+3*plus+'　护甲 +'+2*plus+(xp?'　经验 +'+run.streamXP:''):'';
      update(notice.querySelector('b'),title);
      update(notice.querySelector('span'),more);
    }
    paintThreat(g);paintDamage(g);
  };
}
