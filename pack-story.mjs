// Rebuild the offline cutscenes from the user's local episode files.
// Normal HTML builds reuse the media bank and need neither ffmpeg nor the videos.
import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync, readdirSync, rmSync, rmdirSync, writeFileSync, renameSync, existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {scenes, finaleShots} from './src/storyboard.js';

const folder = process.argv[2];
if (!folder) throw new Error('请传入本地剧集目录，例如 node pack-story.mjs "D:\\剧集"');
const sources = new Map();
for (const name of readdirSync(folder, {recursive:true})) {
  const match = /(?:^|[\\/])P\d+-(\d+)\s.*\.mp4$/i.exec(name);
  if (match) sources.set(Number(match[1]),join(folder,name));
}
// Optional full-length sound files are local inputs. Use them only for episodes
// whose own audio stream is absent and whose cut has a matching timeline.
const soundIndex = process.argv.indexOf('--audio');
const external = new Map();
if (soundIndex >= 0) {
  const dir = process.argv[soundIndex+1];
  if (!dir || dir.startsWith('--')) throw new Error('--audio 后需要本地音轨目录');
  for (const name of readdirSync(dir,{recursive:true})) {
    const file = name.split(/[\\/]/).pop();
    if (!/\.(mp4|m4a|aac|mp3|flac|wav|mkv|ogg)$/i.test(file)) continue;
    const hit = /^(?:P\d+-|第\s*)?(\d{1,2})(?:集|[ ._-])/i.exec(file);
    if (!hit) continue;
    const episode = Number(hit[1]);
    if (external.has(episode)) throw new Error('第 '+episode+' 集有多条候选音轨，请只保留一条');
    external.set(episode,join(dir,name));
  }
  if (!external.size) throw new Error('未识别出本地音轨，例如 02.m4a 或 第02集.mp4');
}
const files = new Map();
const cachePath = 'src/story-media.json';
const old = existsSync(cachePath) && !process.argv.includes('--refresh')
  ? JSON.parse(readFileSync(cachePath,'utf8')) : {};
const temp = mkdtempSync(join(tmpdir(),'mech-episodes-'));
const cache = {};
const exec = (cmd,args) => execFileSync(cmd,args,{windowsHide:true,maxBuffer:16*1024*1024});
function readEpisode(episode) {
  if (files.has(episode)) return files.get(episode);
  const path = sources.get(episode);
  if (!path) throw new Error('缺少第 '+episode+' 集');
  const probe = JSON.parse(exec('ffprobe',['-v','error','-show_entries',
    'stream=codec_type,start_time,duration,width,height,r_frame_rate,avg_frame_rate:format=size','-of','json',path]));
  const video = probe.streams.find(track => track.codec_type === 'video');
  const audio = probe.streams.find(track => track.codec_type === 'audio');
  if (!video || !video.height) throw new Error('无法读取视频轨 '+path);
  const info = {path,video,audio,stamp:probe.format.size};
  if (!audio && external.has(episode)) {
    const local = external.get(episode);
    const voice = JSON.parse(exec('ffprobe',['-v','error','-select_streams','a:0',
      '-show_entries','stream=start_time,duration:format=duration,size','-of','json',local]));
    const track = voice.streams[0];
    const delta = Number(track?.duration ?? voice.format.duration) - Number(video.duration);
    if (!track || !Number.isFinite(delta) || Math.abs(delta) > .25 ||
        Math.abs(Number(track.start_time??0)-Number(video.start_time??0)) > .05) {
      throw new Error('第 '+episode+' 集的音轨或时间轴不匹配，请核对片头和版本。原文件未改动');
    }
    info.local = local;
    info.audio = track;
    info.stamp += '/audio/'+voice.format.size;
  }
  files.set(episode,info);
  return info;
}

function extract(source) {
  const key = source.join('/');
  if (cache[key]) return;
  const [episode,start,end] = source;
  const {path,video,audio,stamp,local} = readEpisode(episode);
  if (old[key]?.stamp === stamp) {
    cache[key] = old[key];
    return;
  }
  if (start < 0 || (end ?? start) > Number(video.duration) || (end != null && end <= start))
    throw new Error('片段时间超出范围 '+key);
  const poster = end ? (start+end)/2 : start;
  // Some clips are 644 pixels wide. Center the cut and omit baked-in subtitles.
  const input = (time,withSound=false) => ['-v','error','-nostdin','-threads','2','-ss',String(time),'-i',path,
    ...(withSound && local ? ['-ss',String(time),'-i',local] : []),
    '-map','0:v:0','-vf','scale=640:480:force_original_aspect_ratio=increase,crop=640:384:(iw-640)/2:0,setsar=1','-map_metadata','-1'];
  const still = exec('ffmpeg',[...input(poster),'-an','-frames:v','1','-c:v','libwebp',
    '-quality','91','-f','image2pipe','-']);
  if (!still.length) throw new Error('空白封面 '+key);
  const item = {stamp,image:'data:image/webp;base64,'+still.toString('base64')};
  if (end) {
    // Include both boundary frames on constant-rate footage. Otherwise a
    // subframe seek can make the first picture start one frame after the sound.
    const [n,d] = video.r_frame_rate.split('/').map(Number);
    const fps = n/d;
    const snap = audio && video.avg_frame_rate===video.r_frame_rate && fps>=20 && fps<=120;
    const from = snap ? Math.floor(start*fps+1e-6)/fps : start;
    const to = snap ? Math.min(+video.duration,Math.ceil(end*fps-1e-6)/fps) : end;
    const seconds = +(to-from).toFixed(6);
    const output = join(temp,'cut.mp4');
    // Trim both streams against the same media clock and soften edit boundaries.
    const sound = audio ? ['-map',local?'1:a:0':'0:a:0','-ac','2','-c:a','aac','-b:a','128k',
      '-af','afade=t=in:d=0.035,afade=t=out:st='+(seconds-.055)+':d=0.055'] : ['-an'];
    exec('ffmpeg',[...input(from,true),'-y','-t',String(seconds),...sound,'-c:v','libx264',
      '-threads','3','-preset','veryfast','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart',output]);
    item.video = 'data:video/mp4;base64,'+readFileSync(output).toString('base64');
    item.voiced = !!audio;
  }
  cache[key] = item;
}

try {
  for (const scene of scenes) {
    extract(scene.cover);
    for (const line of [...scene.intro,...scene.outro]) extract(line.slice(2));
    console.log(scene.title,Object.keys(cache).length);
  }
  for (const source of Object.values(finaleShots)) extract(source);
  writeFileSync(cachePath+'.tmp',JSON.stringify(cache));
  renameSync(cachePath+'.tmp',cachePath);
  const clips=Object.values(cache).filter(asset=>asset.video);
  console.log('过场片段',clips.length,'含本地原声',clips.filter(c=>c.voiced).length);
} finally {
  rmSync(join(temp,'cut.mp4'),{force:true});
  rmdirSync(temp);
}
