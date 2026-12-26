let js=require('fs').readFileSync('初版.js','utf8').replace("const views=[","const views=[[0,4,45,0,4,31],[0,4,213,0,3,250],[-10,6,30,0,9,16],").replace("1234567890","wpalzrt yueio s".replaceAll(" ","").replace('lz','ql')).replace("wpaqlrtyueios","wpaqlertyuios").replace("i==2||i==3","i==5||i==6");
js=js.replace(/indexOf\(e.key\)/,"indexOf(e.key)").replace(/'[a-z]+'.indexOf\(e.key\)/,"'wpsqleurtyoai'.replaceAll(' ','').indexOf(e.key)");
let code=require("esbuild").buildSync({stdin:{contents:js,resolveDir:process.cwd()},bundle:true,minify:true,write:false}).outputFiles[0].text;require('fs').writeFileSync("base.html","<body style='margin:0'><script>"+code+"</script>");


