const {chromium}=require('playwright-core');
(async()=>{const b=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader","--use-angle=swiftshader"]});
try{let p=await b.newPage({viewport:{width:640,height:360}});await p.goto('https://energy-city-skyguard-xq719.neonkangaroo16.chatgpt.site',{waitUntil:'domcontentloaded'});await p.waitForTimeout(15000);
console.log(await p.locator('button:visible').evaluateAll(a=>a.map(b=>b.title||b.ariaLabel||b.innerText)));
await p.keyboard.press('m');await p.waitForTimeout(1800);await p.screenshot({path:'map.jpg',timeout:90000});await p.keyboard.press('m');await p.keyboard.press('f');await p.keyboard.down('Space'); await p.waitForTimeout(8500);await p.keyboard.up('Space');await p.screenshot({path:'up.jpg',timeout:90000});
await p.mouse.move(120,170);await p.mouse.down({button:'right'});await p.mouse.move(540,230,{steps:4});await p.mouse.up({button:'right'});await p.waitForTimeout(2500);await p.screenshot({path:'side.jpg',timeout:90000});
}finally{await b.close()}})()
