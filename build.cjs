const fs=require('node:fs');
const esbuild=require('esbuild');
const check=process.argv.includes('--check');
const out=check?'checks/test.html':'洛洛历险记·机战无双.html';
const js=esbuild.buildSync({entryPoints:['src/main.js'],bundle:true,platform:'browser',format:'iife',target:'es2021',minify:true,define:{__CHECK__:String(check)},write:false,legalComments:'inline'}).outputFiles[0].text;
const themePath='src/theme.mp3';
const themeTag=fs.existsSync(themePath)
  ? '<audio id="theme" loop preload="none" src="data:audio/mpeg;base64,'+fs.readFileSync(themePath).toString('base64')+'"></audio>'
  : '';
const file=fs.readFileSync('src/page.html','utf8').replace('/*CSS*/',()=>fs.readFileSync('src/style.css','utf8')).replace('/*GAME*/',()=>js.replace(/<\/script/gi,'<\\/script')).replace('<!--THEME-->',()=>themeTag);
fs.writeFileSync(out,file+'\n<!--\n'+fs.readFileSync('node_modules/three/LICENSE','utf8')+'\n-->\n');
console.log(out,fs.statSync(out).size,'bytes');
