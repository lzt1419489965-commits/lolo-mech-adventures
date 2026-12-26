const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{createHash}=require('node:crypto')
const hash=x=>createHash('sha256').update(x).digest('hex')
const build=fs.readdirSync('.').filter(f=>/\.(js|cjs|json|wav|html)$/.test(f)&&!/(check|^render-0|verification|qa-result)/.test(f))
const logs={source:Object.fromEntries(build.map(f=>[f,hash(fs.readFileSync(f))])),issues:[],repeats:[]}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']})
 try{
 logs.browser=b.version()
 const newPage=async()=>{
   const p=await b.newPage({viewport:{width:960,height:540}})
   p.on('pageerror',e=>logs.issues.push(e.message.slice(0,300)))
   await p.goto(pathToFileURL(path.resolve('预览.html')).href+'?render&width=960')
   await p.waitForFunction(()=>window.FILM_READY)
   return p
 }
 let p=await newPage()
 const snap=async f=>hash(await p.evaluate(f=>window.jpeg(f),f))
 const before={}
 for(const f of [18,392,584,744,1018,1224]){
   const a=before[f]=await snap(f);await snap((f+526)%1290);const c=await snap(f)
   logs.repeats.push({frame:f,repeat:a===c})
 }
 await p.close();p=await newPage()
 for(let item of logs.repeats)item.newContext=before[item.frame]===await snap(item.frame)
 console.log(logs.repeats,logs.issues)
 fs.writeFileSync('qa-result.json',JSON.stringify(logs,null,2))
 }finally{await b.close()}
})()
