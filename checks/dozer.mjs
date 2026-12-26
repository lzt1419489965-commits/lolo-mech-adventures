import {build} from 'esbuild';
import {chromium} from 'playwright-core';
const {outputFiles}=await build({bundle:true,format:'iife',write:false,stdin:{contents:`
import * as T from 'three';
import {createDozer} from './src/dozer.js';
import {createDesert} from './src/desert.js';
const scene=new T.Scene(),render=new T.WebGLRenderer({antialias:true, preserveDrawingBuffer:true});
render.shadowMap.enabled=true;
render.shadowMap.type=T.PCFSoftShadowMap;
render.setSize(640,410);
let canvas=document.createElement('canvas');canvas.width=1920;canvas.height=820;document.body.style.margin=0;document.body.append(canvas);
let ctx=canvas.getContext('2d');
const camera=new T.PerspectiveCamera(36,640/410,.05,950);
const field=createDesert(scene,render);
const d=createDozer();scene.add(d.root);
window.display=(all)=>{
 all.forEach(([yaw,h,p,z=9.8,y=2.27],i)=>{
 d.pose(p);
 camera.position.set(z*Math.sin(yaw),h,z*Math.cos(yaw));camera.lookAt(0,y,-.1);
 render.render(scene,camera);
 ctx.drawImage(render.domElement,i%3*640,Math.floor(i/3)*410);
 });
}
`,resolveDir:process.cwd()}});
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader']});
try{
 const p=await b.newPage({viewport:{width:1920,height:820}});
 p.on('console',v=>console.log(v.text().slice(0,350)));
 p.on('pageerror',v=>console.log('ERR',v));
 await p.addScriptTag({content:outputFiles[0].text});
 const forms=[[Math.PI,3,{}],[2.48,3.9,{}],[0,5,{}],[1.56,3.9,{}],[2.7,3.6,{morph:1},7.5,1.36],[.66,4,{morph:1},7.5,1.4]];
 const anim=[[.8,4,{attack:.45}],[2.7,3.6,{block:1}],[2.34,4,{skill:.51}],[Math.PI,4,{run:1,phase:1.5}],[.56,4.8,{run:1,phase:.2}],[1.4,4.6,{morph:.68}]];
 for(const [i,list] of [forms,anim].entries()){
 await p.evaluate(a=>window.display(a),list);
 await p.screenshot({path:'checks/dozer'+i+'.jpg',quality:94});
 }
}finally{await b.close()}
