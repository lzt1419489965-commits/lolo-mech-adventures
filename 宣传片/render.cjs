// Local-only frame exporter. The WebGL draw, motion and graphics all use film time.
const fs=require('fs'),{chromium}=require('playwright-core'),http=require('node:http')
const TL=require('./timeline.json')
const lo=Number(process.argv[2]||0),hi=Number(process.argv[3]||TL.totalFrames)
const dir='master'
fs.mkdirSync(dir,{recursive:true})
const file=f=>dir+'/'+String(f).padStart(4,'0')+'.jpg'
const html=fs.readFileSync('预览.html')
const server=http.createServer((req,res)=>{
 if(req.method==='GET'&&req.url.startsWith('/film?')){
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html);return
 }
 const match=req.url.match(/^\/frame\/(\d{1,4})$/)
 if(req.method==='POST'&&match&&+match[1]>=lo&&+match[1]<hi){
  const chunks=[];req.on('data',data=>chunks.push(data))
  req.on('end',()=>{
   fs.writeFileSync(file(+match[1]),Buffer.concat(chunks))
   res.writeHead(200);res.end('OK')
  })
 }else{res.writeHead(204);res.end()}
})
;(async()=>{
 await new Promise(a=>server.listen(0,'127.0.0.1',a))
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']})
 try{
 const p=await b.newPage({viewport:{width:TL.width,height:TL.height}})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,250))})
 p.on('console',e=>{if(e.type()==='error'){errors.push(e.text());console.error(e.text().slice(-300))}})
 await p.goto('http://127.0.0.1:'+server.address().port+'/film?render=1')
 await p.waitForFunction(()=>window.FILM_READY)
 await p.evaluate(async()=>{await document.fonts.ready})
 const t=Date.now()
 const facts=await p.evaluate(()=>{let gl=document.querySelector('canvas').getContext('webgl2');return [gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),film.width,film.height]})
 console.log(b.version(),facts)
 for(let x=lo;x<hi;x+=40){
   const last=Math.min(x+40,hi)
   await p.evaluate(async ([x,y,fps])=>{
     const canvas=document.getElementById('film')
     let previous
     for(let i=x;i<y;i++){
       window.renderFrame(i/fps)
       const data=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.975))
       if(!data||data.size<1000)throw Error('Frame '+i)
       if(previous)await previous
       previous=fetch('/frame/'+i,{method:'POST',body:data}).then(r=>{if(!r.ok)throw Error('write '+i)})
     }
     await previous
   },[x,last,TL.fps])
   if(errors.length)throw Error(errors[0].slice(0,500))
   const ms=Date.now()-t
   console.log(last,hi,Math.round(ms/100)/10+' s',((last-lo)*1000/ms).toFixed(1)+' fps')
 }
 fs.writeFileSync('render-'+lo+'.json',JSON.stringify({browser:b.version(),facts,errors,lo,hi},null,2))
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e.message.slice(0,800));server.close();process.exitCode=1})
