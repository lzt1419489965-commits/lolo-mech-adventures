const {chromium}=require('playwright-core');
(async()=>{const b=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader","--use-angle=d3d11"]});
try{let p=await b.newPage({viewport:{width:640,height:360}});await p.goto('https://energy-city-skyguard-xq719.neonkangaroo16.chatgpt.site',{waitUntil:'domcontentloaded'});await p.waitForTimeout(9500);
console.log(await p.locator('button:visible').evaluateAll(a=>a.map(b=>b.title||b.ariaLabel||b.innerText)));
await p.keyboard.press("7");await p.waitForTimeout(1700);console.log((await p.locator("body").innerText()).slice(0,500));await p.screenshot({path:"photo.jpg",timeout:90000});console.log(await p.locator("button:visible").evaluateAll(a=>a.map(b=>b.title||b.ariaLabel||b.innerText)))
}finally{await b.close()}})()
