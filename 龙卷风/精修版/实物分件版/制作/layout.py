from pathlib import Path
import base64,json
from PIL import Image,ImageFont,ImageDraw
D=Path(__file__).resolve().parent
TEMP=Path('C:/Users/ylzk/AppData/Local/Temp')
specs=[
('正面装机','5ce4e9af','ref','看头部与肩炮之间的比例、橙色盔檐和黑金眼罩。',None),
('五组分件','011c9600','parts','头壳连着颈球，两个耳盖、黑金眼罩和白色面甲可分别查看。',None),
('空壳','1565ef36','bare','看头壳下部的方槽、颈杆和橙色侧壁。',(140,52,214,375,87,528)),
('空壳仰视','94bbe721','under','从下方看盔檐、眼罩安装位和球头。',(173,75,200,410,79,564)),
('装入眼罩','5ec6d1f9','eyes','眼罩下缘保留黑色底板与橙金色折线。',(138,18,180,375,81,528)),
('装入面甲','2e5ad68b','white','耳盖尚未安装。白色面甲两侧有斜向台阶和近乎垂直的立边。',(158,122,282,373,89,545)),
('侧面','b0474d85','profile','对照盔檐前伸量、面甲厚度和双孔耳盖。原图下方有干扰条纹。',(183,77,232,405,80,578)),
('斜下方','162a4398','side','观察面甲下折面和耳盖下面露出的橙色立柱。',(121,38,202,409,75,573)),
('后脑','b1c2defa','back','比较盔壳上下三对横槽、深色底边和铜色颈球。',(116,32,182,418,77,568)),
('斜后方','0d9a8cc8','rear','观察耳罩和后壳之间的厚度关系。',(190,61,208,400,78,567)),
('后侧仰视','5e041b22','iso','看后壳向底部收拢的轮廓和后颈连接处。',(153,67,224,410,78,570))]
def uri(p):return 'data:image/png;base64,'+base64.b64encode(p.read_bytes()).decode()
data=[]
for title,key,file,cap,points in specs:
 r=D/(file+'.png');a=next(TEMP.glob('codex-clipboard-'+key+'*.png'))
 def dims(p,pts):
  if not pts:return None
  x,top,end=pts;w,h=Image.open(p).size
  f=62/(end-top)
  return [w*f,h*f,50-x*f,12-top*f]
 data.append([title,uri(a),uri(r),cap,dims(a,points[:3] if points else None),dims(r,points[3:] if points else None)])
html="""<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>龙卷风 · 头部对照</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#15181c;color:#eee;font:15px/1.6 "Microsoft YaHei",sans-serif}main{width:min(94%,1520px);margin:4vh auto}header,.row{display:flex;justify-content:space-between;align-items:center;gap:12px}h1{font-size:clamp(23px,3vw,34px);margin:0}h1 span{color:#ff9052}nav{display:flex;gap:7px;flex-wrap:wrap;margin:22px 0}button{cursor:pointer;color:#dee2e7;background:#272d33;border:1px solid #383f46;border-radius:6px;padding:9px 14px;font:inherit}button[aria-pressed=true]{background:#ff813a;color:#191a1d;border-color:transparent;font-weight:600}button:hover{border-color:#ffa563}.grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}figure{margin:0;min-width:0}figcaption{margin-bottom:9px;color:#c4cad0}img{cursor:zoom-in;width:100%;height:min(56vh,40vw);object-fit:contain;display:block;background:#262a30;border-radius:6px}small{color:#aeb5be;font-size:13px}p{font-size:17px;margin:17px 0 8px}dialog{border:none;padding:0;background:#20252c;max-width:96vw;max-height:96vh}dialog img{cursor:zoom-out;width:94vw;height:93vh}dialog::backdrop{background:#080a0dd9}#index{font-variant-numeric:tabular-nums;color:#ff9b61;white-space:nowrap}@media(max-width:700px){.grid{grid-template-columns:1fr}img{height:32vh}button{padding:6px 8px;font-size:13px}nav{margin:14px 0}main{margin:16px auto}}
.frame{position:relative;width:100%;aspect-ratio:1;overflow:hidden;background:#32373c;border-radius:6px}.frame img{position:absolute;height:100%;width:100%;background:transparent;border-radius:0}.frame img:not([style]){object-fit:contain}.grid{max-width:1240px;margin:auto}nav{justify-content:center}@media(max-width:700px){.grid{grid-template-columns:1fr 1fr}} </style><main><header><h1><span>龙卷风</span>　头部造型对照</h1><div id="index"></div></header><nav></nav>
<section class="grid"><figure><figcaption>实物参考</figcaption><div class="frame"><img id="a" alt="实物参考"></div></figure><figure><figcaption>实物分件版</figcaption><div class="frame"><img id="b" alt="实物分件版渲染"></div></figure></section>
<p id="desc"></p><small>按左右方向键切换角度，点击图片放大。单件特写按可见头部高度近似对齐。角度、光照与实物拍摄略有差异。</small></main>
<dialog><img alt="放大查看"></dialog>
<script>const views=DATA;const q=s=>document.querySelector(s);let i=0;for(let [k,v] of views.entries()){let x=document.createElement("button");x.textContent=v[0];x.onclick=()=>show(k);q("nav").append(x)}
function show(k){i=(k+views.length)%views.length;let v=views[i];q("#a").src=v[1];q("#b").src=v[2];for(let j=0;j<2;j++){let el=q(j?'#b':'#a'),p=v[4+j];el.style.cssText=p?'width:'+p[0]+'%;height:'+p[1]+'%;left:'+p[2]+'%;top:'+p[3]+'%':''}q("#desc").textContent=v[3];q("#index").textContent=String(i+1).padStart(2,'0')+' / '+views.length;document.querySelectorAll('button').forEach((x,j)=>x.setAttribute("aria-pressed",i==j))}show(0);
let dialog=q("dialog");document.querySelectorAll("figure img").forEach(x=>x.onclick=()=>{q("dialog img").src=x.src;dialog.showModal()});dialog.onclick=()=>dialog.close();window.onkeydown=e=>{if(dialog.open)return;if(e.key=='ArrowRight')show(i+1);if(e.key=='ArrowLeft')show(i-1)};
</script></html>"""
(D/'实物与模型对照.html').write_text(html.replace('DATA',json.dumps(data,ensure_ascii=False)),encoding='utf8')

def board(name,files,cols,w,h):
 sheet=Image.new('RGB',(w*cols,h*((len(files)+cols-1)//cols)),'#30363c')
 for j,file in enumerate(files):
  im=Image.open(D/(file+'.png')).convert('RGBA');im.thumbnail((w,h),Image.Resampling.LANCZOS)
  sheet.paste(im,(j%cols*w+(w-im.width)//2,j//cols*h+(h-im.height)//2),im)
 sheet.save(D/(name+'.png'))
 sheet.thumbnail((1100,600),Image.Resampling.LANCZOS);sheet.save(D/(name+'预览.png'))
board('多角度',['face','side','profile','back','rear','iso'],3,828,787)
board('装配过程',['bare','eyes','white','face'],4,745,745)
board('头部分件',['parts'],1,1380,883)
board('装机效果',['ref'],1,859,755)
board('实物分件版',['face','profile','back'],3,828,787)

