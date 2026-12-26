const {chromium}=require('playwright-core'),path=require('path'),{pathToFileURL}=require('url');
(async()=>{
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
let p=await b.newPage({viewport:{width:980,height:720}});p.on('pageerror',console.log);p.on('console',m=>{if(m.type()==='error')console.log(m.text())});
await p.goto(pathToFileURL(path.resolve('../../暮峡环城·取景对照.html')).href);
for(let k of 'qwertyuiopas'){await p.keyboard.press(k);await p.evaluate(()=>Promise.all([...document.querySelectorAll('main img')].map(i=>i.decode())));if(!(await p.locator('header a').getAttribute('href')).endsWith(k.toUpperCase()))throw Error('link '+k)}
await p.keyboard.press('a');await p.screenshot({path:'compare.jpg'});await p.locator('header a').click({timeout:90000}); console.log(p.url(),await p.locator('canvas').count());await p.screenshot({path:'verifyLink.jpg',timeout:90000})
}finally{await b.close()}})();
