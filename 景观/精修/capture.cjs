const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
(async()=>{
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
const [tag='after',keys='qwertyuiopas',size='640']=process.argv.slice(2);
const p=await b.newPage({viewport:{width:+size,height:+size*9/16}});
p.on('console',m=>{if(m.type()==='error')console.log(m.text())});p.on('pageerror',console.error);
let file=tag=='before'?'base.html':'../../暮峡环城.html';
await p.goto(pathToFileURL(path.resolve(file)).href);
for(let [i,k] of Array.from(keys).entries()){await p.keyboard.press(k);await p.screenshot({path:tag+i+'.jpg',quality:94,timeout:120000});console.log(k,i)}
}finally{await b.close()}})();
