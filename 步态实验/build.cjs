const fs=require('fs'),js=require('esbuild').buildSync({entryPoints:['步态实验/lab.js'],bundle:true,minify:true,write:false}).outputFiles[0].text
const read=p=>fs.readFileSync(p,'utf8')
fs.writeFileSync('机械腿步态实验.html',read('步态实验/index.tpl').replace('/*APP*/',()=>js)+'<!--'+read('node_modules/three/LICENSE')+read('reference/p9/three-locomotion/LICENSE')+'-->')
