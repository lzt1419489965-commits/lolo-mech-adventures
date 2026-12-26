const fs=require('fs'),path=require('path'),here=__dirname,game=path.resolve(here,'../../../龙卷风出战')
process.chdir(game)
const code=fs.readFileSync('build.cjs','utf8').replace("read('hero-transform.json')","read(path.join(here,'hero-transform.json'))").replace(/fs.writeFileSync\(debug\?.+/, "fs.writeFileSync(path.join(here,debug?'test.html':'龙卷风·拇指换边试玩.html'),html)")
new Function('require','here','path',code)(require('module').createRequire(path.join(game,'build.cjs')),here,path)
