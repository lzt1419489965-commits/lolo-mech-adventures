from pathlib import Path
import base64,json
from PIL import Image,ImageFont,ImageDraw
D=Path(__file__).resolve().parent
TEMP=Path('C:/Users/ylzk/AppData/Local/Temp')
specs=[
('正面装机','5ce4e9af','ref','对照眉檐的起伏、眼灯间距和下巴到颈座之间的距离。'),
('斜前方','84fb3276','left','从斜前方观察中脊宽度、耳罩厚度和颊甲折线。'),
('转头','37f111c7','turn','观察耳罩下方的橙红下颌，以及它与后颈黑色护垫的接缝。'),
('低头','d0d6bcdf','tilt','低头时，额前盔檐仍能露出两侧眼灯。'),
('仰视','361cfb06','low','从胸甲下方向上看头部、颈座与两侧肩炮的相对位置。'),
('正面持刀','93202532','guard','沿用原工程的交叉架刀姿势，重点对照两侧肩炮之间的头部轮廓。'),
('肩炮侧视','7603cfd8','reach','沿用横刀姿势，从肩炮旁观察头部的转向、盔沿和下巴位置。'),
('面罩特写','0acf281e','face','白色面罩下缘带有两段斜切边，呼吸槽收在中央折面。'),
('耳罩特写','1246b8f2','side','观察额前双棱、颞侧立板和圆形耳盖之间的层次。'),
('后盔特写','696c9ec5','back','查看后盔的三对横向开孔和底部黑色护垫。')]
def uri(p):return 'data:image/png;base64,'+base64.b64encode(p.read_bytes()).decode()
data=[]
for title,key,file,cap in specs:
 img=D/(file+'.png')
 assert Image.open(img).width>=980,(file,Image.open(img).size)
 data.append([title,uri(next(TEMP.glob('codex-clipboard-'+key+'*.png'))),uri(img),cap])
html="""<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>龙卷风 · 头部对照</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#15181c;color:#eee;font:15px/1.6 "Microsoft YaHei",sans-serif}main{width:min(94%,1520px);margin:4vh auto}header,.row{display:flex;justify-content:space-between;align-items:center;gap:12px}h1{font-size:clamp(23px,3vw,34px);margin:0}h1 span{color:#ff9052}nav{display:flex;gap:7px;flex-wrap:wrap;margin:22px 0}button{cursor:pointer;color:#dee2e7;background:#272d33;border:1px solid #383f46;border-radius:6px;padding:9px 14px;font:inherit}button[aria-pressed=true]{background:#ff813a;color:#191a1d;border-color:transparent;font-weight:600}button:hover{border-color:#ffa563}.grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}figure{margin:0;min-width:0}figcaption{margin-bottom:9px;color:#c4cad0}img{cursor:zoom-in;width:100%;height:min(56vh,40vw);object-fit:contain;display:block;background:#262a30;border-radius:6px}small{color:#aeb5be;font-size:13px}p{font-size:17px;margin:17px 0 8px}dialog{border:none;padding:0;background:#20252c;max-width:96vw;max-height:96vh}dialog img{cursor:zoom-out;width:94vw;height:93vh}dialog::backdrop{background:#080a0dd9}#index{font-variant-numeric:tabular-nums;color:#ff9b61;white-space:nowrap}@media(max-width:700px){.grid{grid-template-columns:1fr}img{height:32vh}button{padding:6px 8px;font-size:13px}nav{margin:14px 0}main{margin:16px auto}}
</style><main><header><h1><span>龙卷风</span>　头部造型对照</h1><div id="index"></div></header><nav></nav>
<section class="grid"><figure><figcaption>实物参考</figcaption><img id="a" alt="实物参考"></figure><figure><figcaption>优化版模型</figcaption><img id="b" alt="优化版渲染"></figure></section>
<p id="desc"></p><small>按左右方向键切换角度，点击图片放大。预览按参考图近似取景，部分角度降低了灯光反射，转头和低头为展示用姿势，原工程的动作与机位已保留。</small></main>
<dialog><img alt="放大查看"></dialog>
<script>const views=DATA;const q=s=>document.querySelector(s);let i=0;for(let [k,v] of views.entries()){let x=document.createElement("button");x.textContent=v[0];x.onclick=()=>show(k);q("nav").append(x)}
function show(k){i=(k+views.length)%views.length;let v=views[i];q("#a").src=v[1];q("#b").src=v[2];q("#desc").textContent=v[3];q("#index").textContent=String(i+1).padStart(2,'0')+' / '+views.length;document.querySelectorAll('button').forEach((x,j)=>x.setAttribute("aria-pressed",i==j))}show(0);
let dialog=q("dialog");document.querySelectorAll("figure img").forEach(x=>x.onclick=()=>{q("dialog img").src=x.src;dialog.showModal()});dialog.onclick=()=>dialog.close();window.onkeydown=e=>{if(dialog.open)return;if(e.key=='ArrowRight')show(i+1);if(e.key=='ArrowLeft')show(i-1)};
</script></html>"""
(D/'实物与模型对照.html').write_text(html.replace('DATA',json.dumps(data,ensure_ascii=False)),encoding='utf8')
sheet=Image.new('RGB',(2970,940),'#323841')
for j,file in enumerate(['face','side','back']):
 im=Image.open(D/(file+'.png')).convert('RGBA')
 sheet.paste(im,(j*990,0),im)
sheet.save(D/'头部三视图.png')
sheet.resize((1188,376),Image.Resampling.LANCZOS).save(D/'三视图小样.png')
for file in ['ref','portrait','turn','left','low','tilt','guard']:
 im=Image.open(D/(file+'.png'))
 im.thumbnail((580,510))
 im.save(D/('check-'+file+'.png'))

