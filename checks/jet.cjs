const esbuild = require('esbuild'), {chromium}=require('playwright-core'),fs=require('fs');
async function run(){
 const code=esbuild.buildSync({stdin:{contents:`
 import * as T from 'three'
 import {createJet} from './src/jet.js'
 import {createDesert} from './src/desert.js'
 const scene=new T.Scene(), renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
 renderer.setSize(864,620)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const camera=new T.PerspectiveCamera(34,864/620,.06,1400)
 const desert=createDesert(scene,renderer)
 let jet=createJet()
 scene.add(jet.root)
 window.renderOne=(x,y,z,p={},height=2.3)=>{
   camera.position.set(x,y,z);camera.lookAt(0,height,0)
   desert.update(x,z,0)
   jet.pose(p)
   renderer.render(scene,camera)
   console.log(JSON.stringify(renderer.info.render))
   return renderer.domElement.toDataURL('image/jpeg',.96)
 }
 `,resolveDir:process.cwd(),loader:'js'},write:false,bundle:true,minify:true}).outputFiles[0].text
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 try{
 const page=await browser.newPage({viewport:{width:864,height:620}})
 page.on('console',x=>console.log(x.text()));page.on('pageerror',x=>console.log(x))
 await page.setContent('<body></body>');await page.addScriptTag({content:code})
 const poses=[[3.6,4.1,-8.1],[0,4.5,8.65],[7,3.5,5.4],[2.4,3.6,7.4,{morph:1,boost:.68},1.27],[3.9,4.6,-6.8,{morph:1},1.21],[0,5.1,8.5,{morph:.49},2.77],[4.78,4,-7.9,{attack:.45}],[4,3,-8,{run:1,phase:1.88}],[8.15,3.3,.74,{morph:1,boost:1},1.16],[0,3,-9,{}],[7.6,4,-4.45,{block:1}],[4,3,8,{skill:.49}],[4,3.8,-7.6,{aim:1}],[3,3.7,-8.6,{aim:1,run:1,phase:2.81}]]
 const picks=process.argv.length>2?process.argv.slice(2).map(Number):poses.map((_,i)=>i)
 for(let i of picks){
  const url=await page.evaluate(p=>window.renderOne(...p),poses[i])
  fs.writeFileSync('checks/jet'+i+'.jpg',Buffer.from(url.split(',')[1],'base64'))
 }
 }finally{await browser.close()}
}
run()

