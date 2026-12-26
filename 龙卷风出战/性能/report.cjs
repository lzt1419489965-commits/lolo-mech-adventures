// Aggregate time and frame counts directly. Do not average the per-run FPS.
const fs=require('node:fs'),assert=require('node:assert/strict')
const label=process.argv[2]||'paired'
const raw=JSON.parse(fs.readFileSync('性能/'+label+'.json','utf8'))
const all=Object.keys(raw.runs[0].tests)
function stats(ver,kinds){
 const runs=raw.runs.filter(r=>r.ver===ver)
 const intervals=[]
 for(const run of runs){
   assert.deepEqual(run.errors,[])
   assert.equal(run.facts.gpu,raw.runs[0].facts.gpu)
   assert.equal(run.facts.msaa,raw.runs[0].facts.msaa)
   assert.equal(run.sha256,runs[0].sha256)
   assert.deepEqual(run.facts.resolution,raw.runs[0].facts.resolution)
   for(const key of kinds){
     const test=run.tests[key]
     assert(test.d.length&&test.summary.seconds>=(key==='skill'?8.9:5.9))
     assert.deepEqual(test.res,[run.facts.resolution.join('x')])
     intervals.push(...test.d)
   }
 }
 const n=intervals.length,time=intervals.reduce((a,b)=>a+b,0)
 intervals.sort((a,b)=>a-b)
 const p=q=>intervals[Math.ceil(n*q)-1]
 return {n,seconds:+(time/1000).toFixed(3),fps:n*1000/time,p50:p(.50),p95:p(.95),p99:p(.99),over55:intervals.filter(t=>t>55).length}
}
const [A,B]=[...new Set(raw.runs.map(r=>r.ver))]
const rows=[]
const names={walk:'步行',turn:'右键拖动视角',combat:'前进并连斩',skill:'闪电旋风劈'}
for(const keys of [...all.map(k=>[k]),all]){
 const a=stats(A,keys),b=stats(B,keys)
 const name=keys.length>1?'合计':names[keys[0]]
 rows.push('| '+[name,a.fps.toFixed(2),b.fps.toFixed(2),(b.fps/a.fps).toFixed(2)+' 倍',a.p95.toFixed(1)+' → '+b.p95.toFixed(1),a.p99.toFixed(1)+' → '+b.p99.toFixed(1)].join(' | ')+' |')
 console.log(keys.join('+'),A,a,B,b,'x'+(b.fps/a.fps).toFixed(3),'+'+((b.fps/a.fps-1)*100).toFixed(1)+'%')
}
if(label==='paired'&&A==='A'&&B==='B'&&all.length===4){
 assert.equal(raw.runs.map(r=>r.ver).join(''),'ABBA')
 assert.deepEqual(raw.viewport,{width:1920,height:1080})
 assert.equal(raw.runs[0].facts.msaa,true)
 assert.deepEqual(raw.runs[0].facts.resolution,[1550,871])
 assert.match(raw.runs[0].facts.gpu,/UHD Graphics 630/)
 const hash=file=>require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex')
 assert.equal(hash('性能/原版.html'),raw.runs[0].sha256)
 assert.equal(hash('性能/paired-新版.html'),raw.runs[1].sha256)
 const before=stats(A,all),after=stats(B,all)
 const details=raw.runs.map((r,i)=>'- 第 '+(i+1)+' 轮'+(r.ver==='A'?'原版':'新版')+'，'+all.map(k=>names[k]+' '+r.tests[k].summary.fps).join('，')+' 帧/秒。').join('\n')
 const doc=`# 龙卷风 · 能源之城　主文件流畅度实测

该版本包含项目同步加入的步态更新，测试中采用默认移动模式。原步态版本见 [流畅版实测](流畅版实测.md)。

平均帧率从 ${before.fps.toFixed(2)} 提高到 ${after.fps.toFixed(2)} 帧/秒，达到原来的 **${(after.fps/before.fps).toFixed(2)} 倍**，提高约 ${Math.round(100*(after.fps/before.fps-1))}%。在 60 Hz 屏幕上，单次刷新约需 16.7 毫秒。

| 操作 | 原版帧/秒 | 新版帧/秒 | 新版 / 原版 | P95 帧间隔（毫秒） | P99 帧间隔（毫秒） |
| --- | ---: | ---: | ---: | ---: | ---: |
${rows.join('\n')}

帧间隔越低越好。P95 表示 95% 的帧间隔不超过该数值，P99 表示 99% 的帧间隔不超过该数值。

## 测试范围

- 在本机 Chrome ${raw.browser} 的无界面模式下打开两个正式 HTML 文件。使用 Intel UHD Graphics 630 和 1920 × 1080 视口，设备像素比为 1。两版的 3D 画布均为 1550 × 871，抗锯齿均已开启。
- 按原版、新版、新版、原版的顺序测试。每个动作开始前重开，依次进行 6 秒步行、6 秒转动视角、6 秒前进并连斩和约 9 秒完整施放大招。每次右键拖动总计 1257 像素。
- 每轮按浏览器 requestAnimationFrame 的时间戳记录游戏持续绘制时的帧间隔，不计加载和静止等待。原版共 ${before.n} 帧、${before.seconds.toFixed(2)} 秒，新版共 ${after.n} 帧、${after.seconds.toFixed(2)} 秒。平均帧率按总帧数除以总时长计算，倍数用未四舍五入的帧率计算。
- 数据反映本机浏览器的绘制节奏，实际显示也受电脑负载、显卡和刷新率影响。保留分辨率与抗锯齿，简化了部分模型倒角、远景几何、阴影和地表细纹。

## 各轮平均帧率

${details}

[查看原始帧间隔记录](paired.json) · [打开本次实测的游戏版本](paired-新版.html)

另有一次四轮测试期间，另一 Chrome 进程的核显 3D 占用率一度达到 86%，部分帧间隔超过 1 秒。同样的前进连斩测试中，原版一轮击落 1 架，另一轮击落 5 架，场景负载不一致。该组数据已整组单独保存，未计入表格。详见 [显卡占用波动时的记录](显卡占用波动.json)。
`
 fs.writeFileSync('性能/实测.md',doc)
}
