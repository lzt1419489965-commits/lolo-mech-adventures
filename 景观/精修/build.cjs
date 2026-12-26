const fs=require('fs'),esbuild=require('esbuild');
let src=['core','terrain','city','hall','road','sites','mine','details','trim','views','finish'].map(n=>fs.existsSync(n+'.js')?fs.readFileSync(n+'.js','utf8'):'').join('\n');
let js=esbuild.buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,minify:true,write:false}).outputFiles[0].text;
let html='<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>暮峡环城 · 暮光精修版</title><style>body{margin:0;overflow:hidden;background:#211e31}</style><body><script>'+js+'</script>';
fs.writeFileSync('../../暮峡环城.html',html);


