const {execFileSync}=require('node:child_process')
const {audio,source,fps,totalFrames}=require('./timeline.json')
const graph=audio.map(({at,from,end},i)=>'[0:a]atrim=start='+from+':duration='+((end-at)/fps)+',asetpts=PTS-STARTPTS,aresample=48000,atrim=end_sample='+((end-at)*1600)+'[a'+i+']')
let curr='a0'
for(let i=1;i<audio.length;i++){
 let overlap=(audio[i-1].end-audio[i].at)*1600
 graph.push('['+curr+'][a'+i+']acrossfade=ns='+overlap+':c1=qsin:c2=qsin[b'+i+']');curr='b'+i
}
graph.push('['+curr+']volume=1.82,afade=t=in:d=0.025,afade=t=out:st='+(totalFrames/fps-.7)+':d=.7,apad,atrim=end_sample='+totalFrames*1600+'[mix]')
execFileSync('ffmpeg',['-v','error','-y','-i',source,'-filter_complex',graph.join(';').replace('d=.7','d=0.7'),'-map','[mix]','-c:a','pcm_s16le','原声剪辑.wav'],{stdio:'inherit'})
