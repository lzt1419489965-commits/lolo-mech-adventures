// Run from the project root after node build.cjs. An isolated headless browser
// opens the actual offline game. No edits are made to the browser user's saves.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const game=path.resolve('洛洛历险记机战王.html');
const shots=path.join(__dirname,'界面验看');
const exe=process.env.CHROME_PATH||['C:/Program Files/Google/Chrome/Application/chrome.exe',
 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(n=>fs.existsSync(n));
(async()=>{
 assert(fs.existsSync(game),'请先构建正式游戏。');
 fs.mkdirSync(shots,{recursive:true});
 const browser=await chromium.launch({executablePath:exe,headless:true,args:['--enable-unsafe-swiftshader','--mute-audio','--num-raster-threads=2']});
 try{
  const p=await browser.newPage({viewport:{width:1366,height:768},offline:true});
  p.setDefaultTimeout(90000);
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,300))});
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,380))}});
  p.on('request',r=>{if(/^https?:/i.test(r.url()))errors.push('联网 '+r.url())});
  const $=q=>p.locator(q);
  const click=q=>$(q).click();
  const key=k=>p.keyboard.press(k);
  const settle=async()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  const shot=async name=>{await settle();await p.screenshot({path:path.join(shots,name+'.jpg'),quality:96})};
  const check=async (tag,selectors,strict=true)=>{
   const fail=await p.evaluate(({selectors,strict})=>{
    const issues=[],rects=[];
    for(const id of selectors){
     const el=document.querySelector(id);
     if(!el||!el.getClientRects().length){issues.push(id+' 不可见');continue}
     const b=el.getBoundingClientRect();
     if(b.left< -2||b.top< -2||b.bottom>innerHeight+2||b.right>innerWidth+2)issues.push(id+' 超出可视区');
     if(strict)for(const [other,r] of rects){
      if(Math.min(b.right,r.right)-Math.max(b.left,r.left)>3&&Math.min(b.bottom,r.bottom)-Math.max(b.top,r.top)>3)issues.push(id+' 与 '+other+' 重叠');
     }
     rects.push([id,b]);
    }
    return issues;
   },{selectors,strict});
   console.log(tag,fail.length?fail:'通过');
   assert.deepEqual(fail,[]);
  };
  await p.goto(pathToFileURL(game).href);
  await $('#hangar:visible').waitFor();
  assert.equal(await p.evaluate(()=>typeof window.gameTest),'undefined');
  assert.equal(await $('.entry').count(),9);
  assert.equal(await $('#stats .track').count(),4);
  assert.deepEqual(await $('.stat').evaluateAll(el=>el.map(e=>e.dataset.meter)),['LV','HP','EN','EXP']);
  const nav=['.brand','#filters','.utilities','#nameplate','#appearance','#information','#stats','#actions','#entries','#campaign','#start'];
  await check('初始机库',nav);
  await p.waitForTimeout(600);
  await shot('01-扫描选人');
  await click('#appearance');assert.equal(await $('#appearance').getAttribute('aria-pressed'),'false');
  await shot('02-彩色实体');
  await key('v');assert.equal(await $('#appearance').getAttribute('aria-pressed'),'true');
  await click('[data-f="2"]');assert.equal(await $('.entry').count(),5);
  await click('#nextUnit');assert.equal(await $('#name').textContent(),'狂野猩');
  await click('[data-f="1"]');assert.equal(await $('.entry').count(),4);
  await click('[data-id="0"]');
  await click('#form');assert.equal(await $('#form').textContent(),'返回机甲');await key('Tab');
  await click('#demo');await click('#manual');assert(await $('#moves').isVisible());await key('i');
  assert(await $('#stats').isVisible());
  await click('[data-f="0"]');
  await click('#sound');await click('#quality');
  assert.equal(await $('#tacticalHud').getAttribute('aria-pressed'),'true');
  await click('#tacticalHud');await click('#tacticalHud');
  assert.equal(await $('#tacticalHud').getAttribute('aria-pressed'),'true');
  await key('v');assert.equal(await $('#episodeHud').getAttribute('aria-pressed'),'true');
  await click('#resume');
  await p.setViewportSize({width:390,height:844});await settle();
  await check('竖屏机库',nav);
  await click('[data-id="8"]');assert.equal(await $('#name').textContent(),'黑铁兽');
  await click('#prevUnit');await click('[data-id="0"]');await shot('03-竖屏选人');
  await p.setViewportSize({width:1280,height:720});await settle();
  await key('g');await $('#storyChapters:visible').waitFor();
  assert.equal(await $('.story-chapter').count(),16);
  await shot('04-单人剧情');
  await key('ArrowRight');assert(await $('#storyStart').isDisabled());
  await key('ArrowLeft');await click('#storyStart');
  await $('#storyDialogue:visible').waitFor();await shot('05-剧情对白');
  await click('#storyNext');await click('#storyPrevious');await key('Escape');
  await click('#storyBack');assert.equal(await $('#name').textContent(),'霹雳火');
  await click('[data-id="1"]');await key('Enter');await $('#battle:visible').waitFor();
  await p.waitForFunction(()=>!document.querySelector('#signal').textContent&&!document.querySelector('#battle').classList.contains('entering'));
  await shot('06-战斗');
  const field=fs.readFileSync(path.join(shots,'06-战斗.jpg')).toString('base64');
  const hasScene=await p.evaluate(async encoded=>{
   const img=new Image();img.src='data:image/jpeg;base64,'+encoded;await img.decode();
   const ctx=document.createElement('canvas').getContext('2d');
   ctx.drawImage(img,0,0,48,27);
   const pixels=ctx.getImageData(8,9,32,11).data;
   let lit=0;
   for(let i=0;i<pixels.length;i+=4)if(pixels[i]+pixels[i+1]+pixels[i+2]>105)lit++;
   return lit>100;
  },field);
  assert(hasScene,'应能在出战后看见荒漠和机甲');
  assert.equal(await $('#pilot').evaluate(el=>getComputedStyle(el).borderRadius),'50%');
  await check('战斗仪表',['#hero','#skill','#mission','#pause','#help']);
  await p.keyboard.down('Shift');await p.keyboard.down('w');
  try{await p.waitForFunction(()=>parseFloat(document.querySelector('#power').style.width)<100)}finally{await p.keyboard.up('w');await p.keyboard.up('Shift')}
  await key('Tab');await p.waitForFunction(()=>document.querySelector('#mode').textContent.startsWith('战斗机'));
  await shot('07-飞行');
  await key('v');assert(await $('#battle.tactical').isVisible());
  assert.equal(await $('#pilot').evaluate(el=>getComputedStyle(el).borderRadius),'50%');
  await shot('09-战术仪表');
  await check('战术仪表',['#hero','#skill','#mission','#pause','#help']);
  await key('v');assert.equal(await $('#pilot').evaluate(el=>getComputedStyle(el).borderRadius),'50%');
  await key('h');assert(await $('#battle').isHidden());await key('h');await click('#pause');
  await shot('08-暂停');
  await check('暂停页',['#status','#growthReport','#guide','#options','#more','#resume']);
  const scrolling=await p.evaluate(()=>['#guide','#overlay .panel'].map(q=>{
   const n=document.querySelector(q),s=getComputedStyle(n);
   return {q,height:n.clientHeight,content:n.scrollHeight,max:s.maxHeight,overflow:s.overflowY}
  }).filter(n=>n.content>n.height+2));
  assert.deepEqual(scrolling,[],JSON.stringify(scrolling));
  for(const [width,height] of [[960,540],[390,844],[1280,720]]){
   await p.setViewportSize({width,height});await settle();
   await check('暂停页 '+width+'×'+height,['#status','#growthReport','#guide','#options','#more','#resume']);
  }
  await click('#tacticalHud');assert(await $('#battle.tactical').isVisible());
  await click('#episodeHud');assert.equal(await $('#tacticalHud').getAttribute('aria-pressed'),'false');
  await key('Escape');await key('m');await $('#hangar:visible').waitFor();
  assert.equal(await $('#heroName').textContent(),'超音速');
  await click('#sound');await click('#tacticalHud');await click('#resume');
  assert.equal(await p.evaluate(()=>localStorage.getItem('mech-king.display')),'tactical');
  await p.goto(pathToFileURL(path.join(shots,'原片与实机对照.html')).href);
  for(const [index,time] of ['03:07','08:02','00:04'].entries()){
   await $('nav button').nth(index).click();
   await p.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())));
   assert((await $('#stamp').textContent()).includes(time));
   const paths=await p.evaluate(()=>[...document.links].map(a=>a.href));
   for(const link of paths)assert(fs.existsSync(require('node:url').fileURLToPath(link)),link);
  }
  await click('header a');await $('#hangar:visible').waitFor();
  assert(p.url().endsWith('#episode'));
  await click('#sound');assert.equal(await $('#episodeHud').getAttribute('aria-pressed'),'true');
  assert.equal(await p.evaluate(()=>localStorage.getItem('mech-king.display')),'tactical');
  await click('#resume');await click('#start');await $('#battle:not(.entering):visible').waitFor();
  assert.equal(await $('#battle.tactical').count(),0);
  await key('m');await $('#hangar:visible').waitFor();
  console.log('原片对照及原片仪表入口通过，原有仪表偏好已保留。');
  assert.deepEqual(errors,[]);
  console.log('离线正式版界面检查通过，共 9 名角色，16 个章节。');
 }finally{await browser.close()}
})().catch(e=>{console.error(String(e.stack||e).slice(0,950));process.exitCode=1});
