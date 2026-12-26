const {chromium}=require('playwright-core');
(async()=>{const b=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader","--use-angle=swiftshader"]});
try{let p=await b.newPage({viewport:{width:880,height:500}});p.on('pageerror',console.log);
await p.goto(process.argv[2]||'https://energy-city-skyguard-xq719.neonkangaroo16.chatgpt.site',{waitUntil:'domcontentloaded'});await p.waitForTimeout(11500); console.log((await p.locator('body').innerText()).slice(0,800));await p.screenshot({path:'view.jpg'});
}finally{await b.close()}})()

