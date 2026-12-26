const {chromium}=require("playwright-core"),path=require("node:path"),{pathToFileURL}=require("node:url");
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--allow-file-access-from-files','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const p=await browser.newPage({viewport:{width:1400,height:918}});
 p.on('pageerror',console.error);p.on('console',msg=>{if(msg.type()==='error')console.log(msg.text())});
 await p.route('http**/*',r=>r.abort());
 await p.goto(pathToFileURL(path.resolve(__dirname,'../超音速·模型预览.html')).href,{timeout:60000});
 await p.waitForSelector('#front:enabled',{timeout:60000});
 const screen=async name=>{await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok())))); await p.screenshot({path:path.join(__dirname,name+'.jpg'),quality:91,timeout:30000});};
 console.log(await p.locator('#tris').innerText());
 await p.locator('#sword').click(); await screen('armed');
 console.log('armed',await p.locator('#tris').innerText());
 await p.locator('#compare').click();await screen('compare'); console.log('returned',await p.locator('#tris').innerText());
 await p.locator('#compare').click();
 for(const view of ['head','back','quarter']){await p.locator('#'+view).click();await screen('view_'+view)}
 await p.locator('#wire').click();console.log('wire',await p.locator('#wire').getAttribute('aria-pressed'));
 await p.locator('#wire').click();await p.locator('#reset').click();console.log('front',await p.locator('#front').getAttribute('aria-pressed'));
 await p.setViewportSize({width:412,height:820});await screen('mobile');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
