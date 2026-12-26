const {chromium}=require('playwright-core'),fs=require('fs');
(async()=>{
 const b=await chromium.launch({headless:true,channel:'chrome',args:['--disable-gpu','--mute-audio']})
 try{
 const p=await b.newPage({viewport:{width:1280,height:720}})
 await p.setContent('<canvas width=1280 height=720></canvas>')
 if(fs.existsSync('mark.js'))await p.addScriptTag({path:'mark.js'})
 for(let mode of process.argv.slice(2)){
 const out=await p.evaluate(async mode=>{
  const canvas=document.querySelector('canvas'),c=canvas.getContext('2d');
  const g=c.createLinearGradient(0,0,0,720)
  g.addColorStop(0,'#2c133d');g.addColorStop(.4,'#a4434b');g.addColorStop(.51,'#ffc28a');g.addColorStop(.59,'#784769');g.addColorStop(1,'#21192d')
  c.fillStyle=g;c.fillRect(0,0,1280,720)
  if(mode==='glyphs'){
    c.fillStyle='#fafafa';c.font='900 300px Microsoft YaHei';c.fillText('龙卷风',20,340);c.font='bold 184px Microsoft YaHei';c.fillText('能源之城',30,600)
  }else if(mode==='all'){
    for(let i=0;i<6;i++){drawMark(c,213+426*(i%3),180+360*(i>2),400,(i+1)/6)}
  }else{
   if(mode==='logo')c.clearRect(0,0,1280,720)
   drawMark(c,640,360,mode==='logo'?1180:800,1)
  }
  return canvas.toDataURL('image/png').split(',')[1]
 },mode);fs.writeFileSync('mark-'+mode+'.png',Buffer.from(out,'base64'))
 }
 }finally{await b.close()}
})()
