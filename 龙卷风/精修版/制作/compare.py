from pathlib import Path
from base64 import b64encode
path=Path(__file__).resolve().parents[1]
ref=Path(r'C:\Users\ylzk\AppData\Local\Temp\codex-clipboard-36911a1b-f700-42fd-97cc-7eb212cdf4f2.png')
def png(file):return 'data:image/png;base64,'+b64encode(file.read_bytes()).decode()
html="""<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><title>龙卷风 · 原图与精修模型对照</title>
<meta name="viewport" content="width=device-width, initial-scale=1"><style>
*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;background:#1a1918;color:#f8f6ef;font-family:"Microsoft YaHei",sans-serif}
main{width:min(94vw,calc((100svh - 136px)*1.176),1180px);min-width:min(94vw,380px);padding:16px 0}
header,footer,nav{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
h1{margin:0;font-size:clamp(18px,3.3vw,24px);letter-spacing:2px}h1 span{color:#f68b43;font-size:13px;margin-left:14px;font-weight:normal;letter-spacing:1px}
nav{background:#33302d;border-radius:9px;padding:4px}
button{font:inherit;font-size:13px;border:0;border-radius:6px;background:transparent;color:inherit;padding:6px 12px;cursor:pointer}
button[aria-pressed=true]{color:#201710;background:#ffab65}button:hover{box-shadow:0 0 0 1px #f8ceaf}
figure{--split:48%;position:relative;overflow:hidden;border-radius:10px;margin:13px 0;aspect-ratio:667/567;touch-action:none;user-select:none}
img,input{position:absolute;inset:0;width:100%;height:100%;margin:0}
#ref{clip-path:inset(0 calc(100% - var(--split)) 0 0)}
#bar{position:absolute;left:var(--split);top:0;width:2px;bottom:0;background:#fff;box-shadow:0 0 6px #0006;transform:translateX(-50%)}
#bar::after{position:absolute;top:52%;transform:translate(-50%,-50%);content:'‹  ›';background:#201d19de;border:2px solid #fff;border-radius:99px;color:white;font:22px/35px Arial;width:35px;text-align:center;white-space:pre}
input{opacity:0;cursor:ew-resize;touch-action:pan-y}
figure:focus-within{outline:2px solid #ffab65;outline-offset:3px}
footer{font-size:12px;color:#c4c0ba}b{font-weight:normal;color:white}
@media(max-width:540px){header{gap:10px;justify-content:center}footer span{display:none}}
</style></head><body><main>
<header><h1>龙卷风<span>横刀突进</span></h1><nav aria-label="查看方式"><button data-v="100">原截图</button><button data-v="48" aria-pressed="true">滑动对照</button><button data-v="0">精修模型</button></nav></header>
<figure id="view"><img src="RENDER_PNG" alt="Blender 模型第 75 帧"><img id="ref" src="ORIGINAL_PNG" alt="提供的实拍截图"><div id="bar"></div><input aria-label="原截图覆盖比例" type="range" min="0" max="100" value="48" step="0.1"></figure>
<footer><b>左侧　实拍原图</b><span>左右拖动分界线，或使用方向键</span><b>右侧　模型渲染</b></footer></main>
<script>
const slider=document.querySelector('input'),box=document.querySelector('figure'),bar=document.getElementById('bar'),buttons=[...document.querySelectorAll('button')];
function show(x){slider.value=x;box.style.setProperty('--split',x+'%');bar.hidden=x==0||x==100;buttons.forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.v)==(bar.hidden?x:48)))}
slider.oninput=()=>show(Number(slider.value));buttons.forEach(b=>b.onclick=()=>show(Number(b.dataset.v)));show(48);
</script></body></html>"""
(path/'原图与模型对照.html').write_text(html.replace('ORIGINAL_PNG',png(ref)).replace('RENDER_PNG',png(path/'横刀突进.png')),encoding='utf-8')
