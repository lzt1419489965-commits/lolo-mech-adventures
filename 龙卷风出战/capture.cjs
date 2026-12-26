const {chromium}=require('playwright-core')
const {pathToFileURL}=require('url')
const args=process.argv.slice(2)
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio']})
 try{
   let p=await b.newPage({viewport:{width:640,height:480}})
   p.on('pageerror',e=>console.log(e.stack.slice(0,750)))
   p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(-650))})
   await p.goto(pathToFileURL(process.cwd()+'/test.html').href,{timeout:90000})
   await p.evaluate(()=>{window.freeze=true;document.body.classList.add('compare')})
   let snap=async n=>p.screenshot({path:'对照/game'+n+'.jpg',quality:95})
   await snap('HUD')
   for(let n of args){
     await p.evaluate(n=>seekSkill(+n),n);await snap(n)
   }
   console.log(await p.evaluate(()=>inspectGame()))
 }finally{await b.close()}
})()
