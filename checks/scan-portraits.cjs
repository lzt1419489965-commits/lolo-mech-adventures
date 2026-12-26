// Render the same nine in-game models from slightly different cameras.
// No screenshots or original episode artwork are embedded in the portraits.
const esbuild=require('esbuild'),{chromium}=require('playwright-core'),fs=require('node:fs');
const dry=process.argv.includes('--proof');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const page=await browser.newPage({offline:true});
 page.on('pageerror',console.error);
 const js=esbuild.buildSync({stdin:{contents:`
 import * as T from 'three';
 import {makeModel,rest,roster} from './src/roster.js';
 import {createDesert} from './src/desert.js';
 const scene=new T.Scene(),renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
 const source=new T.Scene();createDesert(source,renderer);scene.environment=source.environment;scene.environmentIntensity=.83;
 const camera=new T.OrthographicCamera(-1,1,1,-1,.01,200);
 for(let [x,y,z,c,int] of [[-4,5,4,0xfff5e4,3.05],[4,1,2,0xcceeff,1.54],[2,3,-3,0x96dcff,4.32]]){
  const l=new T.DirectionalLight(c,int);l.position.set(x,y,z);scene.add(l)
 }
 scene.add(new T.HemisphereLight(0xf4fcff,0xa8bad8,1.57))
 const shots=[
  [4.315,.525,.07,.19],[4.16,.532,.05,.22],[4.095,.546,.06,.044],[4.195,.55,.03,.16],
  [3.91,.655,.01,-.25],[4.155,.62,.025,-.19],
  [2.44,1.26,.12,-.19],[2.44,1.26,.12,-.19],[2.44,1.26,.12,-.19]
 ];
 const proof=document.createElement('div');
 document.body.style.cssText="margin:0;display:grid;grid-template-columns:repeat(3,220px);background:#061429";
 renderer.setSize(384,384);
 window.capture=id=>{
  const m=makeModel(id);m.pose(rest());scene.add(m.root);
  const [y,half,angle,rotation]=shots[id];
  camera.position.set(0,y+11*angle,11);camera.lookAt(0,y,0);
  camera.zoom=1/half;camera.updateProjectionMatrix();m.root.rotation.y=Math.PI+rotation;
  renderer.render(scene,camera);scene.remove(m.root);
  const out=document.createElement('canvas');out.width=out.height=216;
  const c=out.getContext('2d');c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  c.drawImage(renderer.domElement,0,0,216,216);out.style.background='radial-gradient(#355583,#081933)';
  document.body.append(out);return out.toDataURL('image/webp',.954)
 };
 window.total=roster.length;`,resolveDir:process.cwd()},bundle:true,minify:true,write:false}).outputFiles[0].text;
 await page.setViewportSize({width:660,height:648});await page.addScriptTag({content:js});
 const portraits=[];
 const n=await page.evaluate(()=>total);
 for(let i=0;i<n;i++)portraits.push(await page.evaluate(i=>capture(i),i));
 if(portraits.some(p=>p.length<3200)||n!==9)throw Error('必须检查渲染结果');
 await page.screenshot({path:'checks/scan-portraits.jpg',quality:96});
 fs.writeFileSync(dry?'checks/scan-portraits.json':'src/portraits.json',JSON.stringify(portraits));
 console.log('头像',n,'总长度',JSON.stringify(portraits).length);
 }finally{await browser.close()}
})().catch(e=>{console.error(String(e).slice(0,800));process.exitCode=1});
