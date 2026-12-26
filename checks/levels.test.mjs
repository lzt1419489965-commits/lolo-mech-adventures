import {test} from 'node:test';
import assert from 'node:assert/strict';
import {pilotRank,rankAt,beginRun,awardXP,attributes,opponent,missionReward,levelName} from '../src/levels.js';

const store=new Map();
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
const warrior=(name,atk=91,def=79)=>({name,atk,def});
function start(spec){
  const growth=beginRun(spec);
  const maxHP=growth.rank.maxHP;
  return {growth,spec,hp:maxHP-39,maxHP,energy:48,elapsed:0,sound:{play(){}}};
}

test('人物初值、上限和属性成长',()=>{
  for(const [spec,level,xp] of [[warrior('霹雳火'),2,57],[warrior('力霸天'),2,87],
    [warrior('黑铁兽'),1,0],[warrior('猛虎王'),20,100],[warrior('狂野猩'),20,100]]){
    const x=pilotRank(spec);
    assert.equal(x.level,level);assert.equal(x.xp,xp);
  }
  const spec=warrior('测试甲');
  assert.equal(levelName(20),'SUPER');
  assert.equal(rankAt(spec,-99).level,1);
  assert.equal(rankAt(spec,5003).level,20);
  for(let i=1;i<20;i++){
    const a=attributes(spec,i),b=attributes(spec,i+1);
    assert.equal(b.attack-a.attack,3);assert.equal(b.defense-a.defense,2);
    assert.equal(b.maxHP-a.maxHP,7);
    assert.ok(b.regen>a.regen&&b.power>a.power);
  }
});

test('多次击破跨级，确实增加生命上限和能量，胜利奖励分开记录',()=>{
  const g=start(warrior('霹雳火'));
  awardXP(g,10);awardXP(g,40);
  const run=g.growth;
  assert.equal(run.rank.level,3);assert.equal(run.rank.xp,7);
  assert.equal(g.maxHP-g.hp,39);assert.equal(g.energy,68);
  assert.equal(run.start.level,2);assert.equal(run.earned,50);
  assert.equal(run.fromLevel,2);
  assert.equal(run.streamXP,50);
  awardXP(g,221,true);
  assert.equal(run.rank.level,5);assert.equal(run.rank.xp,28);
  assert.equal(run.victoryXP,221);assert.equal(run.defeatedXP,50);
  assert.equal(store.get('luoluo.growth.v1.霹雳火'),'428');
  assert.equal(pilotRank(warrior('力霸天')).xp,87);
  const next=start(g.spec);
  assert.equal(next.growth.earned,0);assert.deepEqual(next.growth.start,run.rank);
  assert.equal(next.growth.lastUpgrade,-10);
});

test('满级封顶，不重复获得升级加成',()=>{
  const g=start(warrior('测试乙'));
  assert.equal(awardXP(g,1899),1899);
  assert.equal(g.growth.rank.level,19);
  assert.equal(awardXP(g,34),1);
  assert.equal(g.growth.rank.level,20);assert.equal(g.growth.rank.xp,100);
  const hp=g.hp;
  assert.equal(awardXP(g,999),0);assert.equal(g.hp,hp);
  assert.equal(g.growth.earned,1900);
  assert.equal(awardXP(g,NaN),0);
});

test('损坏档案、禁用存储和其它标签页均不能倒退角色进度',()=>{
  const id='luoluo.growth.v1.测试丙';
  store.set(id,'undefined');
  const spec=warrior('测试丙');
  const g=start(spec);
  assert.equal(g.growth.start.level,1);
  assert.equal(awardXP(g,-7),0);
  assert.equal(awardXP(g,Infinity),0);
  store.set(id,'207');
  assert.equal(awardXP(g,15),15);
  assert.equal(store.get(id),'222');
  assert.equal(g.growth.earned,15);
  const stable=globalThis.localStorage;
  try{
    globalThis.localStorage={getItem(){throw Error('disabled')},setItem(){throw Error('disabled')}};
    assert.equal(awardXP(g,81),81);
    assert.equal(pilotRank(spec).points,303);
    assert.equal(pilotRank(spec).temporary,true);
  }finally{globalThis.localStorage=stable}
  assert.equal(pilotRank(spec).points,303);
  awardXP(g,4);
  assert.equal(pilotRank(spec).temporary,false);
  assert.equal(store.get(id),'307');
});

test('首领、普通、训练和非战斗关奖励区分',()=>{
  const mob=opponent(8,false,1,{type:'clear'},2);
  const boss=opponent(6,true,1,{type:'duel'},2);
  assert.ok(boss.xp>mob.xp&&boss.level>mob.level&&boss.attack>mob.attack);
  assert.equal(opponent(4,true,1,{},2).level,20);
  assert.equal(opponent(12,false,1,{training:true},5).xp,0);
  assert.equal(opponent(8,false,1,{type:'clear'},20).level,mob.level);
  assert.ok(opponent(8,false,3,null,20).level>mob.level);
  assert.ok(missionReward({type:'escape'})>0);
  assert.ok(missionReward(null)>0);
});
