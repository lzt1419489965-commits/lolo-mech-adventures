const {chromium}=require('playwright-core');
(async()=>{const b=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader","--use-angle=d3d11"]});
try{let p=await b.newPage({viewport:{width:640,height:360}});await p.goto('https://energy-city-skyguard-xq719.neonkangaroo16.chatgpt.site',{waitUntil:'domcontentloaded'});await p.waitForTimeout(9500);
console.log(await p.locator('button:visible').evaluateAll(a=>a.map(b=>b.title||b.ariaLabel||b.innerText)));
p.setDefaultTimeout(45000);
for(let [i,t] of ['','南城门','中央大厅','西北观测站','东南飞行库','北谷采能井','紫晶矿山'].entries()){
if(i){await p.keyboard.press('m');await p.waitForTimeout(700);if(i==1)console.log(await p.locator('body').innerText());let item=p.getByText(t,{exact:true}).first();if(!await item.count())break;await item.click();await p.getByText('快速前往',{exact:true}).first().click();await p.waitForTimeout(2100)}
await p.screenshot({path:'shot'+i+'.jpg'});console.log(i)
}
}finally{await b.close()}})()
