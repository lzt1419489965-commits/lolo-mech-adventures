const fs=require('fs'),{spawnSync}=require('child_process')
const [dir,rows=5,columns=5,width=320,list]=process.argv.slice(2),n=rows*columns
const files=list?list.split(',').map(k=>String(k).padStart(4,'0')+'.jpg'):fs.readdirSync(dir).filter(n=>/^[0-9]{4}\.jpg$/.test(n)).sort()
for(let j=0;j<files.length;j+=n){
const images=files.slice(j,j+n).map(n=>fs.readFileSync(dir+'/'+n))
const r=spawnSync('ffmpeg',['-v','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','pipe:0','-vf','scale='+width+':-2,tile='+columns+'x'+Math.ceil(images.length/columns)+':padding=2','-frames:v','1','-q:v','3','-y',dir+'-'+(j/n)+'.jpg'],{input:Buffer.concat(images)})
console.log(r.status,r.stderr.toString().slice(0,280))}
