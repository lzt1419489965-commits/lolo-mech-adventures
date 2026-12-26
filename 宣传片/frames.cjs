const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const [dir='test',str='640',range='shots',step='1']=process.argv.slice(2)
const width=+str,TL=require('./timeline.json')
let frames=[]
if(range==='shots'){
 for(let [i,[start]] of TL.shots.entries()){
 const end=(TL.shots[i+1]?.[0]||TL.totalFrames)-1
 for(const t of [0,.25,.5,.75,1])frames.push(Math.round((end-start)*t+start))
 }
}else if(range.includes('-')){
 const [a,b]=range.split('-').map(Number)
 for(let f=a;f<=b;f+=+step)frames.push(f)
}else frames=range.split(',').map(Number)
const name=f=>dir+'/'+String(f).padStart(4,'0')+'.jpg'
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']})
 try{
 const p=await b.newPage({viewport:{width,height:width*9/16}})
 p.on('pageerror',e=>console.error(e.stack.slice(0,600)))
 p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(-440))})
 await p.goto(pathToFileURL(path.resolve('预览.html')).href+'?render&width='+width)
 await p.waitForFunction(()=>window.FILM_READY,null,{timeout:10000})
 await p.evaluate(async()=>{await document.fonts.ready})
 let prev=Date.now(),i=0
 for(let f of frames){
   const bytes=await p.evaluate(f=>window.jpeg(f),f)
   fs.writeFileSync(name(f),Buffer.from(bytes,'base64'))
   if((++i)%50===0||i===frames.length)console.log('Captured',f,i,frames.length,Math.round((Date.now()-prev)/100)/10+'s')
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,750));process.exitCode=1})
