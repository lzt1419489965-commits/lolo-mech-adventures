const fs=require('node:fs');
const esbuild=require('esbuild');
const check=process.argv.includes('--check');
const out=check?(process.argv.includes('--combat')?'checks/combat-test.html':'checks/test.html'):'洛洛历险记机战王.html';
const media='src/story-media.json';
if (!fs.existsSync(media)) fs.writeFileSync(media, '{}', {flag:'wx'});
const js=esbuild.buildSync({entryPoints:['src/main.js'],bundle:true,platform:'browser',format:'iife',target:'es2021',minify:true,define:{__CHECK__:String(check)},write:false,legalComments:'inline'}).outputFiles[0].text;
const css=['style','story','promise','combat','growth','episode','flight'].map(name=>fs.readFileSync('src/'+name+'.css','utf8')).join('\n');
const file=fs.readFileSync('src/page.html','utf8').replace('/*CSS*/',()=>css).replace('/*GAME*/',()=>js.replace(/<\/script/gi,'<\\/script')).replace(/<audio id="theme"[^>]*><\/audio>/, tag => fs.existsSync('src/theme.mp3')
  ? tag.replace('THEME',fs.readFileSync('src/theme.mp3').toString('base64')) : '');
fs.writeFileSync(out,file+'\n<!--\n'+fs.readFileSync('node_modules/three/LICENSE','utf8')+'\n-->\n');
console.log(out,fs.statSync(out).size,'bytes');
