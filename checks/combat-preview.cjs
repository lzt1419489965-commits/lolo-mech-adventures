// Offline gameplay capture. The sequence issues key events only. No camera,
// XP, actor positions or timescale are written into the game.
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {spawn,spawnSync}=require('node:child_process');
const {once}=require('node:events');
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fps=30,dir=path.join(__dirname,'combat');
const selected=process.argv.slice(2);
const previewOnly=selected.includes('--proof');
const output=path.resolve(__dirname,'..','机战王·高速交锋实机预览.mp4');
const entry=pathToFileURL(path.join(__dirname,'combat-test.html')).href;
const takes=[
  {id:0,slug:'saber',pre:[.87,'','KeyC'],segments:[
    [15,''],[5,'KeyD ShiftLeft KeyE'],[14,'KeyW Space ShiftLeft KeyE'],
    [62,'','KeyQ']
  ]},
  {id:1,slug:'intercept',pre:[.09,''],segments:[
    [40,'Space','Tab'],[10,'KeyW Space ShiftLeft KeyE','KeyC'],[17,'KeyD Space ShiftLeft KeyE'],[12,'KeyD KeyE']
  ]},
  {id:3,slug:'tide',pre:[.58,'KeyW'],segments:[
    [13,'KeyW'],[51,'','KeyQ']
  ]},
  {id:2,slug:'impact',pre:[.34,'KeyW'],segments:[
    [19,'KeyW'],[69,'','KeyQ']
  ]}
];
const partPath=t=>path.join(dir,'take-'+t.slug+'.mp4');
async function record(){
  fs.mkdirSync(dir,{recursive:true});
  const errors=[];
  const browser=await chromium.launch({headless:true,executablePath:process.env.MECH_BROWSER||'C:/Program Files/Google/Chrome/Application/chrome.exe',
    timeout:180000,args:['--enable-unsafe-swiftshader','--mute-audio','--disable-background-networking',
      ...(process.env.MECH_SOFTWARE?['--use-angle=swiftshader']:[])]});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720},offline:true,deviceScaleFactor:1});
    page.setDefaultTimeout(180000);
    page.on('pageerror',e=>errors.push(e.stack));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
    await page.goto(entry,{waitUntil:'load'});
    assert.equal(await page.evaluate(()=>!!window.gameTest),true,errors.join('\n'));
    await page.evaluate(()=>{if(!gameTest.game.dynamic)document.getElementById('cameraMode').click()});
    await page.evaluate(()=>{
      const held=new Set();
      const key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
      window.move=([dt,codes,tap])=>{
        const keys=codes?codes.split(' '):[];
        for(const k of held)if(!keys.includes(k)){key(k,false);held.delete(k)}
        for(const k of keys)if(!held.has(k)){key(k,true);held.add(k)}
        if(tap){key(tap,true);key(tap,false)}
        const {game:g,renderer,draw}=gameTest;
        draw(dt);
        const error=renderer.getContext().getError();
        if(error)throw new Error('WebGL '+error);
        return [g.id,g.kills,g.growth?.rank.level,g.growth?.rank.xp,g.elapsed?.toFixed(2),g.pos.y.toFixed(2)];
      };
    });
    for(const t of takes){
      if(selected.length&&!previewOnly&&!selected.includes(t.slug))continue;
      await page.evaluate(id=>{
        if(gameTest.state()==='battle')move([.01,'','KeyM']);
        document.querySelector('[data-id="'+id+'"]').click();document.getElementById('start').click();
      },t.id);
      await page.evaluate(args=>move(args),t.pre);
      const file=partPath(t);
      const ff=previewOnly?null:spawn('ffmpeg',[
        '-hide_banner','-nostdin','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate',String(fps),
        '-vcodec','mjpeg','-i','pipe:0','-an','-vf','scale=in_range=full:out_range=tv,format=yuv420p',
        '-c:v','libx264','-threads','2','-crf','16','-preset','fast','-movflags','+faststart',file
      ],{windowsHide:true,stdio:['pipe','ignore','inherit']});
      const exit=ff?once(ff,'exit'):null;
      if(ff)ff.stdin.on('error',e=>errors.push(e.message));
      let frames=0,snap;
      try{
        for(const [length,keys,tap] of t.segments){
          let left=length;
          while(left){
            const step=Math.min(left,previewOnly?7:1);
            snap=await page.evaluate(args=>move(args),[step/fps,keys,left===length?tap:null]);
            const jpg=await page.screenshot({type:'jpeg',quality:94,timeout:120000});
            frames+=step;left-=step;
            if(ff){if(!ff.stdin.write(jpg))await once(ff.stdin,'drain')}
            else fs.writeFileSync(path.join(dir,'proof-'+t.slug+'-'+String(frames).padStart(3,'0')+'.jpg'),jpg);
            if(errors.length)throw new Error(errors.join('\n'));
            if(frames%30===0)console.log(t.slug,frames,snap.join(' / '));
          }
        }
      }finally{if(ff)ff.stdin.end()}
      if(exit)assert.equal((await exit)[0],0);
      assert.equal(snap[0],t.id);
      if(t.id===2)assert.ok(snap[2]>2,'Expected a level-up');
      console.log(t.slug,'frames',frames,'end',snap.join(' / '));
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
  if(previewOnly||!takes.every(t=>fs.existsSync(partPath(t))))return;
  const list=path.join(dir,'combat-takes.txt');
  fs.writeFileSync(list,takes.map(t=>"file '"+path.basename(partPath(t))+"'").join('\n')+'\n');
  const merge=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-nostdin','-y','-f','concat','-safe','1','-i',list,
    '-an','-c:v','copy','-movflags','+faststart',output],{windowsHide:true,stdio:'inherit'});
  assert.equal(merge.status,0);console.log('preview',output,fs.statSync(output).size);
}
record().catch(e=>{console.error(e);process.exitCode=1});
