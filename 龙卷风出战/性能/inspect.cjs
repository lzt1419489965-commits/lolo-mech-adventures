const {chromium}=require('playwright-core'), {pathToFileURL}=require('url'), assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']})
 try{
 const paths={A:'性能/原版测试.html',C:'test.html'}
 const files=process.argv[2]||'AC'
 const logs={}
 for(const ver of files){
 let p=await b.newPage({viewport:{width:1440,height:810}})
 p.on('pageerror',e=>console.error(e.message.slice(0,300)))
 p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(-400))})
 await p.goto(pathToFileURL(process.cwd()+'/'+paths[ver]).href)
 await p.evaluate(()=>window.freeze=true)
 const shot=async n=>{await p.screenshot({path:'性能/'+ver+'-'+n+'.png'})}
 let info=await p.evaluate(()=>{
   const {draws,tris}=inspectGame()
   const a=window.batchesNow?.()||[]
   return {draws,tris,batches:a.slice(0,15),scene:a.reduce((n,m)=>n+m[3],0)}
 })
 console.log(ver,info)
 await shot('entry')
 const log=logs[ver]=[]
 const run=async n=>log.push(await p.evaluate(n=>{
   steps(n);snap();const {draws,tris,feet,...rest}=inspectGame();return rest
 },n))
 await p.keyboard.press('r');await p.mouse.move(650,377);await p.mouse.down({button:'right'});await p.mouse.move(713,412);await p.mouse.up({button:'right'})
 await run(1);await shot('pan')
 await p.keyboard.down('w');await run(48);await p.keyboard.up('w')
 await p.keyboard.press('r');await p.keyboard.down('w');await run(60)
 await p.keyboard.down('Shift');await run(60);await p.keyboard.up('Shift')
 await p.keyboard.up('w');await shot('walk')
 await p.keyboard.press('r')
 for(const f of [30,82,165,240]){
   await p.evaluate(f=>seekSkill(f),f);await shot('skill'+f)
 }
 await p.keyboard.press('r');await p.keyboard.press('e');await run(180);await run(361);await run(45)
 await p.keyboard.press('r');await p.keyboard.press('Tab');await run(132);await p.keyboard.down('w');await run(60)
 await p.keyboard.up('w');await shot('flight')
 console.log(ver,log.map(t=>[t.pos.map(x=>+x.toFixed(3)),t.yaw,t.form,t.frame,t.kills]))
 await p.keyboard.press('r')
 const end=await p.evaluate(()=>{
   dispatchEvent(new PointerEvent('pointerdown',{button:0,clientX:innerWidth*.5,clientY:innerHeight*.6}))
   dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}))
   steps(1200);snap()
   const {draws,tris,feet,...rest}=inspectGame();return rest
 })
 console.log('Full route:',end.state,end.hp,end.kills)
 log.push(end)
 assert.equal(end.state,'win')
 await p.close()
 }
 if(files==='AC'){assert.deepEqual(logs.A,logs.C);console.log('All recorded states matched.')}
 }finally{await b.close()}
})()
