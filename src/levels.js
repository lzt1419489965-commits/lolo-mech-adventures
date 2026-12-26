// Each pilot carries the same progression into the campaign and free battles.
// The level and EXP are a single bounded counter, so a multi-kill never loses
// the remainder and a corrupt record cannot create an over-levelled pilot.
export const LEVEL_CAP = 20;
export const EXP_STEP = 100;
const LIMIT = (LEVEL_CAP - 1) * EXP_STEP;
const initial = {
  '霹雳火':[2,57], '力霸天':[2,87], '超音速':[5,0], '急先锋':[5,0],
  '猛虎王':[20,0], '狂野猩':[20,0], '金铁兽':[8,0], '银铁兽':[5,0], '黑铁兽':[1,0]
};
const memory = new Map();
const keyFor = name => 'luoluo.growth.v1.' + name;
const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v));

function baseline(name) {
  const [level,xp] = initial[name] ?? [1,0];
  return (level-1)*EXP_STEP+xp;
}
function read(name) {
  const saved = memory.get(name);
  let points = saved?.points ?? baseline(name), temporary = saved?.temporary ?? false;
  try {
    const raw = localStorage.getItem(keyFor(name));
    if (raw != null && /^\d{1,4}$/.test(raw) && +raw <= LIMIT) {
      points = Math.max(points,+raw);
      if (points === +raw) temporary = false;
    }
  } catch { temporary = true; }
  return {points,temporary};
}

export function attributes(spec,level) {
  const n = level-1;
  const attack = spec.atk + 3*n;
  const defense = spec.def + 2*n;
  const maxHP = Math.round(3.5*defense);
  return {attack,defense,maxHP,power:attack/spec.atk,regen:16+.35*n};
}
export function rankAt(spec,points,temporary=false) {
  points = Number.isSafeInteger(points) ? clamp(points,0,LIMIT) : baseline(spec.name);
  const level = 1+Math.floor(points/EXP_STEP), maxed = level===LEVEL_CAP;
  const xp = maxed ? EXP_STEP : points%EXP_STEP;
  return {points,level,maxed,xp,temporary,...attributes(spec,level)};
}
export function pilotRank(spec) {
  const {points,temporary} = read(spec.name);
  return rankAt(spec,points,temporary);
}
export function levelName(level) {
  return level===LEVEL_CAP ? 'SUPER' : 'Lv.'+level;
}

// One run spans the road and the subsequent bridge fight in the same chapter.
export function beginRun(spec) {
  const rank = pilotRank(spec);
  return {
    rank, start:rank, earned:0, victoryXP:0, defeatedXP:0,
    lastAward:-10, streamXP:0, lastUpgrade:-10, fromLevel:rank.level
  };
}
export function awardXP(game,points,victory=false) {
  const run = game.growth, prev = run.rank;
  if (prev.maxed || !Number.isSafeInteger(points) || points <= 0) return 0;
  // Read again at award time. A second local tab may already have advanced
  // this character. Count only this battle's share in the report.
  const {name} = game.spec;
  const base = Math.max(prev.points,read(name).points);
  const gain = Math.min(LIMIT-base,points);
  const value = base+gain;
  let temporary = false;
  try { localStorage.setItem(keyFor(name),String(value)); }
  catch { temporary = true; }
  memory.set(name,{points:value,temporary});
  const next = run.rank = rankAt(game.spec,value,temporary);
  run.earned += gain;
  if (victory) run.victoryXP += gain;
  else run.defeatedXP += gain;
  if (game.elapsed-run.lastAward>.7) run.streamXP=0;
  run.streamXP+=gain;
  run.lastAward=game.elapsed;
  if (next.level>prev.level) {
    if (game.elapsed-run.lastUpgrade>1.9) run.fromLevel=prev.level;
    run.lastUpgrade=game.elapsed;
    // A level gives the new armor capacity immediately, preserving damage.
    game.hp = Math.min(next.maxHP,game.hp+next.maxHP-game.maxHP);
    game.maxHP = next.maxHP;
    game.energy = Math.min(100,game.energy+20);
    if (!victory) game.sound.play('upgrade');
  }
  return gain;
}

const officers = {4:20,5:20,6:8,7:6,9:4,10:5};
export function opponent(kind,big,round,mission,playerLevel) {
  if (mission?.training) return {level:0,health:1,attack:1,xp:0};
  const elite = kind===7 || kind===9 || kind===10;
  // Later free waves scale only partway. Revisiting the same story stage
  // keeps the opposition fixed so that earned upgrades remain noticeable.
  const bonus = mission ? 0 : Math.floor((playerLevel-1)/4);
  const level = big ? Math.min(LEVEL_CAP,(officers[kind]??6)+bonus)
                    : Math.min(15,(elite ? 3 : 1)+round-1+bonus);
  const xp = (big ? 38 : elite ? 12 : 9) + clamp(level-playerLevel,-4,5);
  return {level,xp,health:1+(level-1)*(big?.012:.018),attack:1+(level-1)*.02};
}
export function missionReward(mission) {
  return mission ? (mission.type==='escape' || mission.training ? 40 : 25) : 50;
}
