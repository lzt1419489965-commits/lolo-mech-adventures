const fs=require('fs');
const names=['岩脊入口','南城门','中央大厅','西北观测站','东南飞行库','北谷采能井','地下石桥','高空环廊','南山隘口','运输闸门','主塔上空','一号机坪'];
let notes=[
'降低入口视点，补足桥面拼缝、箱体和近景碎石。塔身、晶体和山脊保留独立设计。',
'打开原先封闭的门体，补充通道照明和支撑结构。沿桥可以直接看见大厅。',
'调整穹顶和环形基座的比例，让晶体、灯条在地面形成反射。',
'降低视点，补出观测塔底座、侧屋、停机坪与山壁。天线的轮廓仍有差别。',
'打开两座机库，增加纵深、灯光、平台和斜坡。没有加入飞行器。',
'在晶体外增加分层井座、立柱、环架和管道，保留地面检修空间。',
'增加桥面细节、护栏灯、熔岩和紫色矿脉。此处为独立地下空间。',
'从平台高度观察近处的塔柱和供能管，调整视角以保留塔身和天空。',
'在道路两侧增加山体、门架和货箱。道路走向与原版不同。',
'机位转向隘口，补上沿路的山岩和运输设施。此段保留直路。',
'调整塔冠层次、塔窗、环形灯带和周围晶体。塔顶轮廓保留独立设计。',
'移开遮挡视线的立柱，增加机坪灯带与外墙。机坪为空置状态。'];
let read=n=>JSON.parse(fs.readFileSync('clean'+n+'Report/compare.json','utf8'));
let b=read('before'),a=read('final');
const shots=names.map((name,i)=>({name,key:'QWERTYUIOPAS'[i],note:notes[i],scores:[b.frames[i].score,a.frames[i].score],pics:['ref','before','final'].map(k=>'data:image/jpeg;base64,'+fs.readFileSync(k+i+'.jpg').toString('base64'))}));
let html=`<!doctype html><html lang=zh-CN><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>暮峡环城 · 十二处取景对照</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#12121b;color:#eeeefa;font:15px/1.6 system-ui,"Microsoft YaHei",sans-serif}main{max-width:1540px;margin:auto;padding:4vw}header{display:flex;align-items:center;justify-content:space-between;gap:20px}h1{font-size:clamp(24px,3vw,42px);margin:6px 0}small{letter-spacing:3px;color:#ffcb93}a{color:#19151a;background:#ffd195;text-decoration:none;padding:10px 18px;border-radius:8px;white-space:nowrap}nav{display:grid;grid-template-columns:repeat(6,1fr);gap:7px;margin:24px 0}button{border:1px solid #393746;border-radius:6px;background:#211f2c;color:inherit;font:inherit;cursor:pointer;padding:9px 2px}button.selected{background:#45344a;border-color:#ecbc91}b{display:inline-block;min-width:22px;color:#ffc88f;margin-right:5px}article{display:grid;grid-template-columns:1fr 1fr;gap:18px}figure{margin:0}img{width:100%;display:block;aspect-ratio:16/9;border-radius:7px;cursor:zoom-in}figcaption{font-size:14px;color:#c8c6d6;margin:7px 0 0}summary{cursor:pointer;color:#ffcd9e;margin:14px 0}details img{width:min(600px,100%)}footer{border-top:1px solid #3e3a4b;color:#acacc1;padding-top:12px;font-size:13px}p{margin:12px 0}h2{margin:14px 0;font-size:20px}dialog{border:0;padding:0;background:#171624;width:min(94vw,1400px)}dialog::backdrop{background:#08070be0}dialog img{cursor:zoom-out;max-height:90vh;object-fit:contain} @media(max-width:850px){nav{grid-template-columns:repeat(3,1fr);font-size:13px}article{grid-template-columns:1fr}header{flex-wrap:wrap}main{padding:20px}}
</style><main><header><div><small>暮峡环城 · REA VIDEO</small><h1>十二处取景对照</h1></div><a href="暮峡环城.html">打开纯场景 ↗</a></header>
<nav></nav><h2></h2><article><figure><img><figcaption>原版 · 拍照模式</figcaption></figure><figure><img><figcaption>精修版 · 纯场景</figcaption></figure></article><p id=note></p>
<details><summary>查看同一地点的初版画面</summary><img></details>
<footer>点击图片放大，按左右方向键切换。字母键在对照页与纯场景中通用。<p id=score></p>参考图来自原站拍照模式，隐藏了主角，仍可见部分场景人物、载具或阴影。精修版仅含环境。机位为手动近似匹配，素材与建模独立。rea-video 每秒抽取一组画面，比较 12 组取景。分数受明暗、构图和画面内容影响，不能换算为还原百分比。</footer>
</main><dialog><img></dialog>
<script>
const shots=${JSON.stringify(shots)},nav=document.querySelector('nav'),dialog=document.querySelector('dialog');let index=0;
function select(i){index=(i+12)%12;let s=shots[index];document.querySelector('header a').href='暮峡环城.html#'+s.key;document.querySelector('header a').textContent='打开此机位 ↗';document.querySelector('h2').textContent=String(index+1).padStart(2,'0')+'  /  '+s.name;
[0,2,1].forEach((j,k)=>{let el=document.querySelectorAll('main img')[k];el.src=s.pics[j];el.alt=s.name+['原版','初版','精修版'][j];el.onclick=()=>{dialog.querySelector('img').src=el.src;dialog.showModal()}});
document.getElementById('note').textContent=s.note;document.getElementById('score').textContent='本机位 rea-video 对比分数　初版 '+s.scores[0].toFixed(3)+'　精修版 '+s.scores[1].toFixed(3)+'　　 12 组综合　初版 ${b.score}　精修版 ${a.score}';Array.from(nav.children).forEach((b,j)=>b.classList.toggle('selected',j===index))}
shots.forEach((s,i)=>{let b=document.createElement('button');b.innerHTML='<b>'+s.key+'</b>'+s.name;b.onclick=()=>select(i);nav.append(b)});
dialog.onclick=()=>dialog.close();document.onkeydown=e=>{let i='qwertyuiopas'.indexOf(e.key.toLowerCase());if(i<0&&e.key.startsWith('Arrow'))i=(index+(e.key==='ArrowRight'?1:11))%12;if(i>=0){dialog.close();select(i)}};select(0);
</script></html>`;
fs.writeFileSync('../../暮峡环城·取景对照.html',html);

