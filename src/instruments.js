import {pilotRank, LEVEL_CAP, EXP_STEP} from './levels.js';

// Single-stroke display lettering for the cockpit. The Chinese labels and
// the numbers remain text so reading and zooming do not depend on a font.
const paths={
  L:'M0 0v14h10',
  V:'M0 0l5 14 5-14',
  X:'M0 0l10 14M10 0L0 14',
  I:'M1 0h8M5 0v14M1 14h8',
  N:'M0 14V0l10 9V0m0 9v5',
  F:'M0 14V4l4-4h6M0 7h8',
  O:'M0 4l4-4h2l4 4v6l-4 4H4l-4-4Z',
  R:'M0 14V0h7l3 3v2L7 8H0m3 0 7 6',
  M:'M0 14V0l5 6 5-6v14',
  A:'M0 14V5l5-5 5 5v9M0 8h10',
  T:'M0 0h10M5 0v14',
  S:'M10 0H3L0 3v4h10v4l-3 3H0',
  P:'M0 14V0h7l3 3v2L7 8H0',
  D:'M0 0h5l5 5v4l-5 5H0Z',
  H:'M0 0v14M0 7h10M10 0v14',
  E:'M10 0H4L0 4v10h10M0 7h8',
  K:'M0 0v14M0 8l10-8M3 6l7 8'
};
export function readout(text){
  const letters=Array.from(text,(glyph,i)=>
    '<path d="'+paths[glyph]+'" transform="translate('+(2+i*16)+' 2)"/>').join('');
  return '<svg aria-hidden="true" viewBox="0 0 '+(text.length*16-2)+' 18">'+letters+
    '</svg><span class="sr-only">'+text+'</span>';
}

export function showInstruments(host,spec){
  const rank=pilotRank(spec);
  const rows=[
    ['LV','等级',rank.level,LEVEL_CAP,rank.maxed?'SUPER':'火力 '+rank.attack,'SPD'],
    ['HP','生命',rank.maxHP,rank.maxHP,'护甲 '+rank.defense,'HP'],
    ['EN','能量',100,100,'机动 '+spec.spd,'EN'],
    ['EXP','经验',rank.xp,EXP_STEP,rank.maxed?'已满级':'还差 '+(EXP_STEP-rank.xp),'ATK']
  ];
  host.title = (rank.maxed ? '已达到最高等级 · 火力 '+rank.attack : '击破敌军和完成战斗获得经验。每 100 点升一级，火力 +3，护甲 +2，能量恢复加快。')
    + (rank.temporary?' 当前进度只能在本页保留。':' 自由战斗与单人剧情共用等级。');
  host.innerHTML=rows.map(([symbol,caption,value,limit,note,tone])=>{
    return `<div class="stat ${tone}" data-meter="${symbol}">
      <div class="stat-name">${readout(symbol)}<span>${caption}</span><em>${note}</em>
        <b>${value}<span> / ${limit}</span></b>
      </div>
      <div class="track" aria-hidden="true"><i style="width:${value/limit*100}%"></i></div>
    </div>`;
  }).join('');
}
