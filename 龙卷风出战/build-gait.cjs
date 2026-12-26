const fs=require('fs'),es=require('esbuild'),read=f=>fs.readFileSync(f,'utf8')
const asset=require('./hero-transform.json')
for(const g of Object.values(asset[1])){
 const raw=Buffer.from(g[2],'base64'),map=new Map,verts=[],ids=[]
 for(let i=0;i<raw.length;i+=12){
 const k=raw.toString('latin1',i,i+12)
 if(!map.has(k)){map.set(k,map.size);verts.push(raw.subarray(i,i+12))}
 ids.push(map.get(k))
 }
 g[2]=Buffer.concat(verts).toString('base64')
 g[3]=Buffer.from(new Uint32Array(ids).buffer).toString('base64')
}
require('./optimize-hero.cjs')(asset)
const src="import * as T from 'three';import {TwoBoneIK} from '../reference/p9/three-locomotion/src/ik/TwoBoneIK.ts';const s=new T.Scene(),asset="+JSON.stringify(asset)+";"+read('game.js').split('const rotorJoints')[0]+read('gait.js')+read('gait-preview.js')
const js=es.buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,minify:true,write:false}).outputFiles[0].text
fs.writeFileSync('../龙卷风·步态对照.html',read('gait-preview.tpl').replace('/*APP*/',()=>js)+'<!--'+read('../node_modules/three/LICENSE')+read('../reference/p9/three-locomotion/LICENSE')+'-->')
