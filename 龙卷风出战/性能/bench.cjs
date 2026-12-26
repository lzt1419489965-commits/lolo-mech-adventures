// Run from 龙卷风出战. Time real, active rendered frames in the release, never the idle menu.
const {chromium}=require('playwright-core'), {pathToFileURL}=require('url'), fs=require('fs')
const [label='baseline',order='A',mode='full',size='1920']=process.argv.slice(2)
const viewport={width:+size,height:Math.round(+size*9/16)}
const path={A:'性能/原版.html',B:'../龙卷风·能源之城.html',C:'test.html'}
const file='性能/'+label+'.json'
// Freeze the release for the duration of the comparison, even if a separate
// build runs in the project folder. Each run records the file hash.
if(order.includes('B')){
 const snapshot='性能/'+label+'-新版.html'
 fs.copyFileSync(path.B,snapshot)
 path.B=snapshot
}
function stats(d){
 let n=d.length,ms=d.reduce((a,b)=>a+b,0),a=d.slice().sort((a,b)=>a-b),p=k=>+a[Math.ceil(k*n)-1].toFixed(2)
 return {frames:n,seconds:+(ms/1000).toFixed(3),fps:+(n*1000/ms).toFixed(2),p50:p(.5),p95:p(.95),p99:p(.99),max:p(1),over50:d.filter(t=>t>50).length}
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']})
 try{
 let report={viewport,browser:b.version(),runs:[]}
 for(let ver of order){
 const p=await b.newPage({viewport,deviceScaleFactor:1})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,500))})
 p.on('console',e=>{if(e.type()==='error'){errors.push(e.text().slice(-700));console.log(errors.at(-1))}})
 await p.goto(pathToFileURL(process.cwd()+'/'+path[ver]).href,{timeout:90000})
 let facts=await p.evaluate(()=>{
   const cv=document.querySelector('canvas'),gl=cv.getContext('webgl2'),info=gl.getExtension('WEBGL_debug_renderer_info')
   return {gpu:gl.getParameter(info.UNMASKED_RENDERER_WEBGL),resolution:[cv.width,cv.height],msaa:gl.getContextAttributes().antialias,loadMs:Math.round(performance.now())}
 })
 console.log(ver,facts)
 const sha256=require('node:crypto').createHash('sha256').update(fs.readFileSync(path[ver])).digest('hex')
 const run={ver,facts,sha256,errors,tests:{}}
 report.runs.push(run)
 const test=async kind=>{
   const result=await p.evaluate(async ({kind,mode})=>{
     const cv=document.querySelector('canvas')
     const raf=()=>new Promise(resolve=>requestAnimationFrame(resolve))
     const key=(code,down=true)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}))
     const shoot=down=>dispatchEvent(new PointerEvent(down?'pointerdown':'pointerup',{button:0,clientX:innerWidth*.43,clientY:innerHeight*.6}))
     const wait=ms=>new Promise(r=>setTimeout(r,ms))
     key('KeyR');await raf();await raf();await wait(380);await raf()
     const cast=kind==='skill'
     let limit=mode==='quick'?3000:6000
     const d=[],res=new Set()
     let pixels=0
     let previous=await raf(),initial=previous
     if(cast) key('KeyE')
     else if(kind==='walk')key('KeyW')
     else if(kind==='turn') dispatchEvent(new PointerEvent('pointerdown',{button:2}))
     else {key('KeyW');shoot(true)}
     do{
       if(kind==='turn'){
         // Drag the same distance over the same time, independent of render rate.
         const x=Math.round(1257*Math.min(1,(previous-initial)/limit))
         dispatchEvent(new PointerEvent('pointermove',{movementX:x-pixels,movementY:0}))
         pixels=x
       }
       const next=await raf()
       d.push(+(next-previous).toFixed(3));previous=next;res.add(cv.width+'x'+cv.height)
     }while(cast?document.body.classList.contains('casting')&&previous-initial<16000:previous-initial<limit)
     if(kind==='turn')dispatchEvent(new PointerEvent('pointermove',{movementX:1257-pixels,movementY:0}))
     if(!cast){key('KeyW',false);shoot(false);dispatchEvent(new PointerEvent('pointerup',{button:2}))}
     return {d,res:[...res],health:document.getElementById('hp').textContent,count:document.getElementById('count').textContent}
   },{kind,mode})
   result.summary=stats(result.d);run.tests[kind]=result
   console.log(ver,kind,result.summary,result.res,result.count)
   fs.writeFileSync(file,JSON.stringify(report,null,1))
 }
 for(const k of (mode==='quick'?['combat']:mode==='skill'?['skill']:mode==='turn'?['turn']:mode==='all'?['walk','turn','combat','skill']:['walk','combat','skill']))await test(k)
 console.log('total',stats(Object.values(run.tests).flatMap(t=>t.d)))
 await p.close()
 }
 }finally{await b.close()}
})()
