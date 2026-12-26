const {chromium}=require('playwright-core');
(async()=>{const b=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader","--use-angle=d3d11"]});
try{let p=await b.newPage({viewport:{width:480,height:270}});await p.goto('https://energy-city-skyguard-xq719.neonkangaroo16.chatgpt.site',{waitUntil:'domcontentloaded'});await p.waitForTimeout(9500);
console.log(await p.locator('button:visible').evaluateAll(a=>a.map(b=>b.title||b.ariaLabel||b.innerText)));
p.setDefaultTimeout(45000);
for(let [i,t] of ['','南城门','中央大厅','西北观测站','东南飞行库','北谷采能井','地下石桥','高空环廊','南山隘口','运输闸门','主塔上空','一号机坪'].entries()){
if(i){await p.keyboard.press('m');await p.waitForTimeout(700);if(i==1)console.log(await p.locator('body').innerText());let item=p.getByText(t,{exact:true}).first();if(!await item.count())break;await item.evaluate(el=>el.click());await p.getByText('快速前往',{exact:true}).first().evaluate(el=>el.click());await p.waitForTimeout(2100)}
await p.keyboard.press('7');await p.waitForTimeout(480);let cb=p.getByRole('checkbox').first();
if(await cb.count()&&await cb.isChecked())await cb.evaluate(el=>el.click());
await p.waitForTimeout(900);console.log(i,await cb.count(),await p.locator('canvas:visible').count());
await p.screenshot({timeout:90000,style:'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}',path:'ref'+i+'.jpg',quality:94});await p.keyboard.press('Escape');await p.waitForTimeout(400);
}
}finally{await b.close()}})()


