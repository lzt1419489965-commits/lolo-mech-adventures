const {chromium}=require('playwright-core');
(async()=>{const b=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader","--use-angle=swiftshader"]});
try{let p=await b.newPage({viewport:{width:640,height:360}});await p.goto('https://energy-city-skyguard-xq719.neonkangaroo16.chatgpt.site',{waitUntil:'domcontentloaded'});await p.waitForTimeout(15000);
console.log(await p.locator('button:visible').evaluateAll(a=>a.map(b=>b.title||b.ariaLabel||b.innerText)));
await p.keyboard.press('m');await p.waitForTimeout(1800);for(let [i,t] of ['主城','井下'].entries()){await p.getByText(t,{exact:true}).first().click({timeout:60000});await p.screenshot({path:'level'+i+'.jpg',timeout:80000})}
}finally{await b.close()}})()
