const {chromium}=require('playwright-core');
(async()=>{const b=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader","--use-angle=swiftshader"]});
try{let p=await b.newPage({viewport:{width:960,height:540}});p.on('pageerror',console.log);
await p.goto(process.argv[2]||'https://energy-city-skyguard-xq719.neonkangaroo16.chatgpt.site',{waitUntil:'domcontentloaded'});for(let i of [6,1]){await p.keyboard.press(String(i));await p.screenshot({path:'test'+i+'.jpg'})}
}finally{await b.close()}})()

