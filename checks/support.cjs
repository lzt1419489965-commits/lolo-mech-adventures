const esbuild=require('esbuild'),{chromium}=require('playwright-core'),fs=require('node:fs');
(async()=>{
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const page=await browser.newPage();page.on('pageerror',console.error);page.on('console',m=>console.log(m.text()));
 const js=esbuild.buildSync({stdin:{contents:`
 import * as T from 'three';
 import {rest} from './src/roster.js'; import {warrior as makeModel} from './src/support.js';
 import {createDesert} from './src/desert.js';
 const scene=new T.Scene(),r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
 const test=new T.Scene();createDesert(test,r);scene.environment=test.environment;
 const camera=new T.OrthographicCamera(-1,1,1,-1,.01,200);
 for(let [x,y,z,c,int] of [[-4,5,4,0xfff1dc,3.3],[4,1,2,0xcce6ff,1.7],[1,2,-2,0xaad6ff,3]]){
 const l=new T.DirectionalLight(c,int);l.position.set(x,y,z);scene.add(l)}
 scene.add(new T.HemisphereLight(0xfff6f3,0xb2adcb,1.36))
 window.portrait=(id,full)=>{
 const m=makeModel(id);m.pose(rest());scene.add(m.root);
 const y=full?2.26:id>=6?3.01:id===2?3.849:id===1?3.814:3.96;
 const f=full?3.72:id>=6?1.4:id===2?1.0:id===1?.967:1.07;
 camera.position.set(3,y+1.12,11);camera.lookAt(0,y,0);camera.zoom=1/f;camera.updateProjectionMatrix();
 m.root.rotation.y=Math.PI-.133;
 const k=full?512:144;r.setSize(k,k);r.render(scene,camera);scene.remove(m.root);
 return r.domElement.toDataURL('image/webp',.94)
 };`,resolveDir:process.cwd()},bundle:true,minify:true,write:false}).outputFiles[0].text;
 await page.addScriptTag({content:js});
 const portraits=[];
 for(let i of [0,3,4,5]){
  portraits.push(await page.evaluate(i=>portrait(i,false),i));
  const full=await page.evaluate(i=>portrait(i,true),i);fs.writeFileSync('checks/support'+i+'.webp',Buffer.from(full.split(',')[1],'base64'))
 }
 fs.writeFileSync('checks/support.json',JSON.stringify(portraits));
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

