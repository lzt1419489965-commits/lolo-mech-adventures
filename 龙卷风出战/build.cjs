const fs=require('fs'),read=n=>fs.readFileSync(n,'utf8'),es=require('esbuild');
const hero=JSON.parse(read('hero-transform.json'))
for(const g of Object.values(hero[1])){
 const raw=Buffer.from(g[2],'base64'),map=new Map,verts=[],ids=[]
 for(let i=0;i<raw.length;i+=12){
 let k=raw.toString('latin1',i,i+12)
 if(!map.has(k)){map.set(k,map.size);verts.push(raw.subarray(i,i+12))}
 ids.push(map.get(k))
 }
 g[2]=Buffer.concat(verts).toString('base64')
 g[3]=Buffer.from(new Uint32Array(ids).buffer).toString('base64')
}
require('./optimize-hero.cjs')(hero)
let scene=['core','terrain','city','hall','road','sites','mine','details','trim','finish'].map(n=>read('../景观/精修/'+n+'.js')).join('\n').split('assemble();')[0]+'assemble();'
scene=scene.replace('const ctrl=new OrbitControls(c,r.domElement);','').replace('antialias:true','antialias:devicePixelRatio<=1.3')
scene=require('./optimize-scene.cjs')(scene)
const debug=process.argv.includes('test')
const skill=['gait','motion','chopper','sweep','cyclone'].map(n=>read(n+'.js')).join('\n')
let src="import {TwoBoneIK} from '../reference/p9/three-locomotion/src/ik/TwoBoneIK.ts';"+scene+'\n;(()=>{const asset='+JSON.stringify(hero)+';\n'+skill+'\n'+read('game.js')+'})();'
const js=es.buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,minify:true,write:false,define:{DEBUG:String(debug)}}).outputFiles[0].text
const html=read('ui.html').replace('/*JS*/',()=>js.replace(/<\/script/gi,'<\\/script'))+'<!--'+read('../node_modules/three/LICENSE')+read('../reference/p9/three-locomotion/LICENSE')+'-->'
fs.writeFileSync(debug?'test.html':'../龙卷风·能源之城.html',html)
