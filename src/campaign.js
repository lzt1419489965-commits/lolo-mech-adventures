import {scenes, finaleShots} from './storyboard.js';
import {roster} from './roster.js';
import portraits from './portraits.json';
import media from './story-media.json';

function shot(source) {
  const asset = media[source.join('/')];
  if (!asset) return {};
  return asset;
}

function dialogue([speaker,text,...source]) {
  const [episode, start, end] = source;
  return {speaker,text,episode,start,end,...shot(source)};
}

export const chapters = scenes.map(scene => ({
  ...scene,
  cover:shot(scene.cover).image || portraits[scene.pilot ?? 0],
  hero:scene.hero ?? roster[scene.pilot].name,
  intro:scene.intro.map(dialogue),
  outro:scene.outro.map(dialogue)
}));

export const finaleImages = Object.fromEntries(
  Object.entries(finaleShots).map(([name,source]) => [name,shot(source).image || portraits[0]])
);

// Per-chapter keys keep replays and concurrent tabs from rolling progress back.
const key = id => 'luoluo.campaign.v1.'+id;
const sessionClears = new Set();
function cleared({id}) {
  if (sessionClears.has(id)) return true;
  try { return localStorage.getItem(key(id)) === 'won'; }
  catch { return false; }
}
export function completedChapters() {
  const next = chapters.findIndex(entry => !cleared(entry));
  return next < 0 ? chapters.length : next;
}
export function recordClear(index) {
  const {id} = chapters[index];
  sessionClears.add(id);
  try {
    localStorage.setItem(key(id),'won');
    return true;
  } catch { return false; }
}
