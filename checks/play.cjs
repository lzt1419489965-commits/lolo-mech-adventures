const {chromium}=require('playwright-core'),path=require('node:path'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict'),fs=require('node:fs');
const url=p=>pathToFileURL(path.resolve(p)).href;
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const errors=[];
 try{
 const p=await browser.newPage({viewport:{width:1440,height:900}});
 p.setDefaultTimeout(45000);
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(m.type()!=='warning')console.log(m.type(),m.text())});
 p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
 const evaluate=(f,n)=>p.evaluate(f,n);
 const frame=async(name,t=.017)=>{
  await p.waitForTimeout(130);const details=await evaluate(t=>{
   gameTest.draw(t);let g=gameTest.game;
   return [gameTest.state(),g.id,g.round,g.kills,g.hp,g.pos?.toArray(),g.pose?.morph,gameTest.renderer.info.render.calls]
  },t);
  console.log(name,...details);
  await p.screenshot({path:'checks/'+name+'.jpg',quality:94});
 };
 const press=k=>p.keyboard.press(k),hold=k=>p.keyboard.down(k),release=k=>p.keyboard.up(k);
 const click=sel=>p.locator(sel).click();
 const open=await p.goto(url('checks/test.html'));
 console.log('open',open?.status(),await p.title(),await evaluate(()=>document.body.innerText.slice(0,220)));
 await frame('menu');
 await click('#demo');await frame('demo',.29);await click('#form');await frame('alt',1.45);
 await click('#start');await frame('battleA');
 await hold('w');await frame('run',1.3);await release('w');
 await press('Tab');await frame('transform',.62);await frame('flight',.85);
 await hold('Space');await hold('j');await frame('fire',.44);await release('Space');await release('j');
 await press('Escape');await frame('pause');await press('m');
 await press('Enter');await hold('w');await evaluate(()=>gameTest.draw(1.42));await release('w');await press('q');await frame('ice',.79);await press('m');
 await click('[data-id="2"]');await frame('dozer');
 await press('Enter');await hold('w');await hold('Shift');await frame('run2',1.13);await release('w');await release('Shift');
 await press('q');await frame('up',.37);await frame('slam',.404);await frame('after',1);
 await press('Tab');await frame('tank',1.15);
 await hold('w');await hold('a');await evaluate(()=>gameTest.draw(.43));await release('a');await release('w');
 assert.ok(await evaluate(()=>gameTest.game.yaw>.6&&gameTest.game.pos.x<-.2));
 await press('m');
 await click('[data-f="2"]');await frame('tiger');
 await click('[data-id="7"]');await frame('silver');
 await p.setViewportSize({width:1280,height:720});
 await click('[data-f="0"]');await click('[data-id="1"]');await frame('menu16');
 await p.setViewportSize({width:800,height:600});await frame('menu43');
 await p.setViewportSize({width:1024,height:576});
 for(let i=0;i<9;i++){
  await click('[data-id="'+i+'"]');await press('Enter');
  const res=await evaluate(()=>{
   const {game:g}=gameTest;const d=new Set(['KeyW']);
   for(let n=0;n<61;n++)g.update(.025,d);
   g.press('KeyQ');for(let n=0;n<65;n++)g.update(.025,new Set());
   return [g.id,g.kills,g.pos.toArray().every(Number.isFinite)]
  });
  console.log('ability',res);assert.equal(res[0],i);assert.ok(res[1]&&res[2]);await press('m');
 }
 await click('[data-id="2"]');await click('#start');
 const win=await evaluate(()=>{
  const {game:g}=gameTest;
  const held=new Set(['KeyJ']);
  for(let i=0;i<7000&&!g.done;i++){
   if(g.nearest(11)&&g.skillCD<=0)g.press('KeyQ');
   g.update(.01667,held);
  }
  return [g.kills,g.done,g.hp,g.elapsed]
 });
 console.log('campaign',win);await frame('result');
 assert.equal(win[0],27);assert.equal(win[1],true);
 await click('#resume');
 const fail=await evaluate(()=>{
  const {game:g}=gameTest;
  for(let i=0;i<9500&&!g.done;i++)g.update(.01667,new Set());
  return [g.hp,g.elapsed,g.done]
 });
 console.log('defeat',fail);assert.equal(fail[0],0);assert.equal(fail[2],true);
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
