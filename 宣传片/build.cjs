// Produce a separate offline render page. Never write into the playable game.
const fs=require('node:fs'),path=require('node:path'),es=require('esbuild'),{createRequire}=require('node:module')
const read=p=>fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n')
const here=__dirname,game=path.resolve(here,'../龙卷风出战')
process.chdir(game)
const prefix=read('build.cjs').split('const js=es.buildSync')[0].replace("require('./optimize-hero.cjs')(hero)","")
const getSource=new Function('require',prefix+'\nreturn src')
let src=getSource(createRequire(path.join(game,'build.cjs'))).replace(/\r\n/g,'\n')
const start=src.indexOf('draw(performance.now());')
if(start===-1||!src.includes('drawWorld(cam)'))throw Error('Game build changed')
process.chdir(here)
src=src.slice(0,start)
 .replace('drawWorld(cam)','filmSkill(cam,world,pivot,joints,flight,f)')
 .replaceAll('audio??=new AudioContext();audio.resume()','void 0')
 .replaceAll('Math.random()', 'filmSeed()')
 .replace('addEventListener(\'resize\',resize);resize();reset()', 'reset()')
 .replace('antialias:devicePixelRatio<=1.3','antialias:true,preserveDrawingBuffer:true')
src+='\nconst TL='+read('timeline.json')+';\n'+['mark.js','studio.js','optics.js','grade.js'].map(read).join('\n')+'\n})();'
const js=es.buildSync({stdin:{contents:src,resolveDir:game},bundle:true,minify:true,write:false,define:{DEBUG:'true'}}).outputFiles[0].text
const page=read(path.join(game,'ui.html')).replace('/*JS*/',()=>js.replace(/<\/script/gi,'<\\/script')).replace('</style>',`
body{margin:0;background:#080511;overflow:hidden}body>*:not(#film):not(#player){display:none!important}
#film{display:block;position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(100vw,177.778vh);height:auto;cursor:pointer}
#player{position:fixed;left:50%;bottom:6vh;transform:translateX(-50%);padding:13px 25px;background:#151324e0;color:white;font:600 16px "Microsoft YaHei";border-radius:999px;cursor:pointer;border:1px solid #ffcf78;z-index:10}
</style>`)
fs.writeFileSync('预览.html',page+'<!--'+read('../node_modules/three/LICENSE')+read('../reference/p9/three-locomotion/LICENSE')+'-->')
