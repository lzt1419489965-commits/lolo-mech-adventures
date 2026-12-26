const {chromium}=require('playwright-core'),path=require('node:path'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader']});
 try{
 const p=await browser.newPage({viewport:{width:1280,height:720},offline:true});
 p.setDefaultTimeout(60000);
 const failures=[];p.on('pageerror',err=>{failures.push(err.message);console.log(err)});
 p.on('console',m=>{if(['error'].includes(m.type())){failures.push(m.text());console.log(m.text())}});
 p.on('request',r=>{if(r.url().startsWith('http'))failures.push(r.url())});
 const t=Date.now();
 await p.goto(pathToFileURL(path.resolve('洛洛历险记·机战无双.html')).href);
 await p.waitForSelector('.entry.on');
 console.log('启动用时 ms',Date.now()-t,'角色',await p.locator('.entry').count());
 await p.screenshot({path:'checks/出战选择.jpg',quality:95});
 const key=k=>p.keyboard.press(k), click=s=>p.locator(s).click();
 await click('#sound');await click('#music');await click('#effects');await click('#quality');
 console.log(await p.locator('.toggles').first().innerText());await click('#resume');
 await click('#start');await p.waitForSelector('#battle:visible');
 await key('Tab');
 await p.waitForFunction(()=>document.querySelector('#mode').innerText.startsWith('战斗机'));
 await p.keyboard.down('Space');await p.keyboard.down('j');
 await p.waitForFunction(()=>parseInt(document.querySelector('#mode').innerText.match(/\d+/)?.[0])>=5);
 await p.keyboard.up('Space');await p.keyboard.up('j');
 console.log('飞行',await p.locator('#mode').innerText());
 await p.screenshot({path:'checks/战机飞行.jpg',quality:94});
 await key('Tab');await p.waitForFunction(()=>document.querySelector('#mode').innerText==='机甲');
 await key('Escape');await p.waitForSelector('#overlay:visible');await click('#resume');
 await key('m');await click('[data-id="2"]');await key('Enter');await p.waitForSelector('#battle:visible');
 await p.keyboard.down('w');await p.keyboard.down('Shift');await p.waitForFunction(()=>document.querySelector('#signal').innerText==='');
 await p.keyboard.up('Shift');await p.keyboard.up('w');await key('q');
 await p.waitForFunction(()=>document.querySelector('#score').innerText!=='击破 0 / 27');
 console.log('砸地',await p.locator('#score').innerText());
 await p.screenshot({path:'checks/力霸天战斗.jpg',quality:94});
 await key('m');await p.waitForSelector('#hangar:visible');
 assert.deepEqual(failures,[]);console.log('离线正式版通过');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
