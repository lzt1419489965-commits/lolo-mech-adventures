const {execFileSync}=require('node:child_process'),fs=require('node:fs'),tl=require('./timeline.json')
const filename='../龙卷风·能源之城·游戏宣传片.mp4'
for(let i=0;i<tl.totalFrames;i++){
 const n='master/'+String(i).padStart(4,'0')+'.jpg'
 if(!fs.existsSync(n)||fs.statSync(n).size<1000)throw Error('Missing '+n)
}
const run=(args)=>execFileSync('ffmpeg',['-v','error','-y',...args],{stdio:'inherit'})
const grade='scale=in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p,eq=contrast=1.024:saturation=1.048'
const keyframes=tl.shots.map(([f])=>f/tl.fps).join(',')
run(['-framerate','30','-i','master/%04d.jpg','-i','原声剪辑.wav','-map','0:v:0','-map','1:a:0','-t',String(tl.totalFrames/tl.fps),'-vf',grade,'-c:v','libx264','-preset','fast','-threads','8','-crf','16.5','-pix_fmt','yuv420p','-g','60','-force_key_frames',keyframes,'-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-ar','48000','-metadata','title=龙卷风 · 能源之城','-movflags','+faststart',filename])
console.log('MP4',filename,fs.statSync(filename).size)
run(['-ss','40.86666667','-i',filename,'-frames:v','1','-q:v','1','-update','1','../龙卷风·能源之城·宣传片封面.jpg'])
run(['-i',filename,'-vf','fps=1,scale=256:144,tile=6x8:padding=2','-frames:v','1','-q:v','2','-update','1','成片总览.jpg'])
