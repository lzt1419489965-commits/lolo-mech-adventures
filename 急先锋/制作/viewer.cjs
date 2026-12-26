// node 急先锋/制作/viewer.cjs [正面=帧名.png] [头胸=帧名.png] [height=机体高度]
// 参数中的图片路径相对「急先锋/参考」。不传参数时自动按中文视角名读取。
const fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const path=require('node:path');
const esbuild=require('esbuild');

async function viewer(){
  const $ = id => document.getElementById(id);
  const views = [...document.querySelectorAll('[data-view]')];
  const press = (id,on) => $(id).setAttribute('aria-pressed',String(on));
  const {clamp,degToRad} = THREE.MathUtils;
  const stage=$('stage'), canvas=$('model'), reference=$('reference'), pane=$('pane'), source=$('source');
  const frames=JSON.parse($('frames').textContent);
  $('frames').remove();
  const materials=new Set();
  async function load(id){
    const data=$(id).textContent.trim();
    const bytes=Uint8Array.fromBase64 ? Uint8Array.fromBase64(data) : Uint8Array.from(atob(data),s=>s.charCodeAt(0));
    $(id).remove();
    const gltf=await new GLTFLoader().parseAsync(bytes.buffer,'');
    const model=gltf.scene;
    model.updateMatrixWorld(true);
    const meshes=[];
    let tris=0;
    model.traverseVisible(node=>{
      if(!node.isMesh) return;
      meshes.push(node);
      const g=node.geometry;
      tris+=(g.index?.count ?? g.attributes.position.count)/3;
      for(const m of [].concat(node.material)) materials.add(m);
    });
    if(!tris) throw new Error('GLB 中未找到模型网格');
    const bounds=new THREE.Box3().setFromObject(model,true);
    return {model,meshes,tris,center:bounds.getCenter(new THREE.Vector3()),radius:bounds.getSize(new THREE.Vector3()).length()*.5,projections:new Map()};
  }
  const standing=await load('binary'),armed=$('weapons')?await load('weapons'):null;
  const radius=Math.max(standing.radius,armed?.radius||0);
  let pose;
  const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.autoClear=false;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.NeutralToneMapping;
  renderer.toneMappingExposure=.8;
  const scene=new THREE.Scene();
  function show(next){
    if(pose===next) return;
    if(pose) scene.remove(pose.model);
    pose=next;
    scene.add(pose.model);
    $('tris').textContent=Math.round(pose.tris).toLocaleString('zh-CN')+' 三角面';
    if(armed) press('armed',pose===armed);
  }
  show(standing);
  const room=new RoomEnvironment(), pmrem=new THREE.PMREMGenerator(renderer);
  scene.environment=pmrem.fromScene(room,.04).texture;
  scene.environmentIntensity=.8;
  room.dispose(); pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xe8f5ff,0xffefe1,.57));
  for(const [x,y,z,energy,color] of [
    [-4,7,5,1.9,0xfff9f1],[6,2,4,.72,0xdcefff],[1,4,-5,2.35,0xedf7ff]
  ]) {
    const light=new THREE.DirectionalLight(color,energy);
    light.position.set(x,y,z); scene.add(light);
  }
  const camera=new THREE.OrthographicCamera(-1,1,1,-1,radius/1000,14*radius);
  const orbit=new OrbitControls(camera,canvas);
  Object.assign(orbit,{minZoom:.28,maxZoom:28,zoomToCursor:true,rotateSpeed:.78,zoomSpeed:1.18,screenSpacePanning:true});
  const wire=new THREE.MeshBasicMaterial({wireframe:true,color:0x102137,transparent:true,opacity:.56,depthWrite:false});
  let scheduled=false,lines=false;
  function draw(){
    scheduled=false; renderer.clear(); renderer.render(scene,camera);
    if(lines){
      scene.overrideMaterial=wire; renderer.render(scene,camera); scene.overrideMaterial=null;
    }
  }
  function requestDraw(){
    if(!scheduled){scheduled=true; requestAnimationFrame(draw)}
  }
  function wireframe(on) {
    lines=on; press('wire',on);
    for(const m of materials){
      m.polygonOffset=on; m.polygonOffsetFactor=1; m.polygonOffsetUnits=1;
    }
    requestDraw();
  }
  // 在相机坐标中计算实际顶点边界，避免倾斜的长兵器扩大构图。
  const angles={front:[0,0],quarter:[30,8],side:[90,0],back:[180,0],head:[0,2]};
  function framing(view){
    const {center,meshes,projections}=pose;
    if(projections.has(view)) return projections.get(view);
    const [yaw,pitch]=angles[view].map(degToRad);
    const axis=new THREE.Vector3().setFromSphericalCoords(1,Math.PI/2-pitch,yaw);
    let target=center.clone(),x,y;
    if(view==='head'){
      // 机体头顶 8.0，肩炮高 8.32。特写以头胸段中点为中心。
      target.set(0,bodyHeight*.83125,0);
      x=bodyHeight*.55;
      y=bodyHeight*.49;
    }else{
      camera.position.copy(center).addScaledVector(axis,5*radius);
      camera.lookAt(center); camera.updateMatrixWorld();
      const box=new THREE.Box3(),transform=new THREE.Matrix4(),point=new THREE.Vector3();
      for(const node of meshes){
        transform.multiplyMatrices(camera.matrixWorldInverse,node.matrixWorld);
        const attr=node.geometry.attributes.position;
        for(let i=0;i<attr.count;i++) box.expandByPoint(point.fromBufferAttribute(attr,i).applyMatrix4(transform));
      }
      const mid=box.getCenter(new THREE.Vector3());
      mid.z=0; target.add(mid.applyQuaternion(camera.quaternion));
      ({x,y}=box.getSize(new THREE.Vector3()));
      x*=1.11; y*=1.09;
    }
    const result={axis,target,x,y};
    projections.set(view,result);
    return result;
  }
  let width=1,height=1,span=1,active='front',manual=false;
  function lens(){
    camera.left=-span*width/height/2; camera.right=-camera.left;
    camera.top=span/2; camera.bottom=-span/2;
    camera.updateProjectionMatrix();
    requestDraw();
  }
  function frame(){
    const {axis,target,x,y}=framing(active);
    span=Math.max(x*height/width,y);
    camera.zoom=1;
    camera.position.copy(target).addScaledVector(axis,radius*5);
    orbit.target.copy(target); lens(); orbit.update();
  }
  function resize(){
    width=Math.max(1,stage.clientWidth); height=Math.max(1,stage.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    renderer.setSize(width,height,false);
    if(manual) lens(); else frame();
  }
  function select(id){
    active=id; manual=false;
    for(const button of views) press(button.id,button.id===id);
    $('current').textContent=$(id).textContent;
    if(!reference.hidden) showReference(referenceFor(id));
    frame();
  }
  orbit.addEventListener('change',requestDraw);
  orbit.addEventListener('start',()=>{
    manual=true;
    for(const b of views) press(b.id,false);
    $('current').textContent='自由视角';
  });
  canvas.ondblclick=()=>select('front');
  for(const button of views) button.onclick=()=>select(button.id);
  $('wire').onclick=()=>wireframe(!lines);
  if(armed) $('armed').onclick=()=>{show(pose===armed?standing:armed);select('front')};
  $('reset').onclick=()=>{show(standing); wireframe(false); select('front'); scaleImage(1)};
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||e.target.tagName==='SELECT') return;
    if(e.key==='Escape'&&!reference.hidden) $('compare').click();
    if(/^[1-5]$/.test(e.key)) views[Number(e.key)-1].click();
    if(e.key.toLowerCase()==='w') $('wire').click();
    if(e.key.toLowerCase()==='r') $('reset').click();
  });
  let imageScale=1,dx=0,dy=0,refView='';
  function setImage(){
    const x=Math.max(0,(source.clientWidth*imageScale-pane.clientWidth)/2);
    const y=Math.max(0,(source.clientHeight*imageScale-pane.clientHeight)/2);
    dx=clamp(dx,-x,x);dy=clamp(dy,-y,y);
    source.style.transform='translate('+dx+'px,'+dy+'px) scale('+imageScale+')';
    $('scale').textContent=Math.round(imageScale*100)+'%';
    $('out').disabled=imageScale<=1; $('in').disabled=imageScale>=12;
    pane.style.cursor=imageScale>1?'grab':'zoom-in';
  }
  function scaleImage(value,x=0,y=0){
    const next=clamp(value,1,12);
    dx=x+(dx-x)*next/imageScale; dy=y+(dy-y)*next/imageScale;
    imageScale=next;
    setImage();
  }
  function referenceFor(id){
    if(pose===armed && frames.armed && id!=='head' && id!=='back') return 'armed';
    return id;
  }
  function showReference(view){
    const key=frames[view]?view:(refView||Object.keys(frames)[0]);
    if(!key||refView===key) return;
    refView=key;
    $('which').value=key;
    source.alt='急先锋 · '+$('which').selectedOptions[0].textContent+'参考画面';
    source.src=frames[key]; scaleImage(1);
  }
  source.onload=setImage;
  $('which').onchange=e=>showReference(e.target.value);
  $('compare').onclick=()=>{
    reference.hidden=!reference.hidden;
    press('compare',!reference.hidden);
    if(!reference.hidden) {showReference(referenceFor(active)); scaleImage(1)}
    resize();
  };
  $('out').onclick=()=>scaleImage(imageScale/1.4);
  $('in').onclick=()=>scaleImage(imageScale*1.4);
  $('scale').onclick=()=>scaleImage(1);
  function point(e){
    const rect=pane.getBoundingClientRect();
    return [e.clientX-rect.x-rect.width/2,e.clientY-rect.y-rect.height/2];
  }
  pane.onwheel=e=>{e.preventDefault();scaleImage(imageScale*Math.exp(-e.deltaY*.002),...point(e))};
  const fingers=new Map();
  let tap=null;
  function pinch(){
    const [[x0,y0],[x1,y1]]=[...fingers.values()];
    return [(x0+x1)/2,(y0+y1)/2,Math.hypot(x0-x1,y0-y1)];
  }
  pane.onpointerdown=e=>{
    if(e.button!==0 || fingers.size>=2) return;
    pane.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId,point(e)); tap=fingers.size===1?point(e):null;
  };
  pane.onpointermove=e=>{
    if(!fingers.has(e.pointerId)) return;
    const [x,y]=point(e);
    if(fingers.size===2){
      const [x0,y0,d]=pinch();
      fingers.set(e.pointerId,[x,y]);
      const [x1,y1,d1]=pinch();
      dx+=x1-x0;dy+=y1-y0;
      if(d>0) scaleImage(imageScale*d1/d,x1,y1);
    }else{
      const [x0,y0]=fingers.get(e.pointerId);
      dx+=x-x0;dy+=y-y0;
      fingers.set(e.pointerId,[x,y]);setImage();
    }
  };
  pane.onpointerup=e=>{
    if(fingers.delete(e.pointerId)&&tap&&imageScale===1){
      const [x,y]=point(e);
      if(Math.hypot(x-tap[0],y-tap[1])<5) scaleImage(2,x,y);
    }
    tap=null;
  };
  pane.onlostpointercapture=pane.onpointercancel=e=>{fingers.delete(e.pointerId);tap=null};
  resize(); select('front'); draw();
  $('status').hidden=true;
  new ResizeObserver(resize).observe(stage);
  new ResizeObserver(setImage).observe(pane);
  for(const button of document.querySelectorAll('[data-load]')) button.disabled=false;
}

const style=`
*{box-sizing:border-box}
[hidden]{display:none!important}
:root{--navy:#152e45;--blue:#08669c;--line:#c5d3df;--muted:#516e84;--paper:#fdfefe;--pad:clamp(16px,3vw,54px)}
body{margin:0;background:#e0ebf2;color:var(--navy);font:14px/1.4 "Microsoft YaHei UI","PingFang SC",sans-serif;display:grid;grid-template-rows:auto minmax(0,1fr) auto;height:100vh;height:100dvh;overflow:hidden;user-select:none}
header,nav,footer,.brand,button,.caption,.tags,.readout,.tools,.angles,.hints,.hints span,select{display:flex;align-items:center}
header,footer{background:var(--paper);padding:0 var(--pad);justify-content:space-between;gap:12px}
header{min-height:72px;border-bottom:1px solid var(--line)}
.brand{gap:14px}
.mark{width:39px;height:42px}
h1{margin:0;font-size:23px;letter-spacing:.08em;font-weight:700;white-space:nowrap}
.subtitle{border-left:1px solid var(--line);padding:1px 0 1px 16px;color:var(--muted);letter-spacing:.09em}
button,select{white-space:nowrap;color:inherit;font:inherit;background:none;justify-content:center;border:1px solid transparent;cursor:pointer;border-radius:7px;gap:7px;height:38px;padding-inline:14px}
svg{display:block;flex:none;width:18px;height:18px}
button:disabled{opacity:.42;cursor:default}
button:hover:enabled{background:#e6f0f7}
button:focus-visible,select:focus-visible{outline:3px solid #4aace4;outline-offset:2px}
button[aria-pressed=true],button[aria-pressed=true]:hover:enabled{background:#163d5c;border-color:#163d5c;color:#fff}
nav{gap:8px}
nav button,select,.tools{border:1px solid var(--line);background:#fff}
main{min-height:0;min-width:0;display:flex}
section{min-width:0;min-height:0;flex:1;display:grid;grid-template-rows:46px minmax(0,1fr) 25px;background:radial-gradient(ellipse at 47% 35%,#f4f8fb 4%,#dbe8f1 57%,#c4d6e3 97%);overflow:hidden}
.caption{justify-content:space-between;align-self:end;color:#49657c;height:31px;padding-inline:var(--pad);font-size:13px}
.tags,.readout{gap:9px;letter-spacing:.03em}
.tags svg{width:16px;height:16px}
#current{border-left:1px solid #b4c8d5;padding-left:10px}
#tris{font:12px/1.2 Consolas,monospace;letter-spacing:.02em}
#stage,#pane{min-width:0;min-height:0;position:relative;display:grid;place-items:center;touch-action:none}
#model{display:block;position:absolute;inset:0;width:100%;height:100%;outline:none;cursor:grab}
#model:active,#pane:active{cursor:grabbing!important}
#status{position:absolute;max-width:85%;text-align:center;line-height:1.8;color:#354f67}
#reference{border-left:1px solid #b7c8d4;background:#e6edf2}
#pane{margin:14px var(--pad) 0;overflow:hidden}
#source{display:block;position:absolute;max-width:100%;max-height:100%;pointer-events:none}
#which{height:29px;padding:0 7px}
#which:disabled{border:0;background:none;padding-inline:0;appearance:none;opacity:1;cursor:default}
.tools{overflow:hidden;border-radius:7px}
.tools button{height:28px;border-radius:0;min-width:31px;font-size:17px;padding-inline:8px}
#scale{font:12px Consolas,monospace}
footer{min-height:76px;border-top:1px solid var(--line);padding-bottom:env(safe-area-inset-bottom)}
.angles{gap:4px}
.angles button{font-weight:550;min-width:70px}
.hints{gap:22px;font-size:12px;white-space:nowrap;color:var(--muted)}
.hints span{gap:6px}
.hints svg{width:16px;height:16px}
.touch{display:none}
@media(pointer:coarse){.mouse{display:none}.touch{display:flex}}
@media(max-width:860px){
  header{min-height:62px}footer{justify-content:center;min-height:62px}.subtitle,.hints{display:none}
  section{grid-template-rows:40px minmax(0,1fr) 12px}.caption{align-self:center}
  .tags,.readout{gap:6px}.tags svg{display:none}
}
@media(max-width:730px) and (orientation:portrait){
  main{flex-direction:column}#reference{border:0;border-top:1px solid #b7c8d4;flex:.94}
}
@media(max-width:660px){
  :root{--pad:12px}header{min-height:56px}h1{font-size:19px}.brand{gap:7px}.mark{width:30px;height:32px}
  nav{gap:5px}nav button{height:34px;font-size:13px;padding-inline:9px;gap:4px}#reset span{display:none}
  .angles{width:100%;gap:2px}.angles button{flex:1;min-width:0;height:35px;font-size:13px;padding-inline:0}
  section{grid-template-rows:36px minmax(0,1fr) 8px}.caption{font-size:12px;height:26px}#tris{font-size:11px}
  #pane{margin:3px var(--pad)}.tools button,#which{height:25px}.tools button{min-width:25px;padding-inline:6px}
}
@media(max-height:540px){
  header,footer{min-height:47px}section{grid-template-rows:32px minmax(0,1fr) 4px}.caption{align-self:center}
  button{height:32px}.mark{height:33px}#pane{margin:3px var(--pad)}.tools button,#which{height:23px}#reference .caption{padding-inline:6px;gap:2px}#reference .tags{font-size:11px}#which{padding-inline:3px}.tools button{min-width:20px;padding-inline:4px}
}
@media(max-width:490px){nav button:not(#reset) svg{display:none}nav button{padding-inline:8px}}
@media(max-width:373px){:root{--pad:8px}header{gap:5px}.mark{display:none}nav button{padding-inline:6px}.tags{font-size:11px}#which{padding-inline:3px}.tools button{min-width:21px;padding-inline:3px}}
`;

function build(dir=path.resolve(__dirname,'..'),options={}){
  function glb(name){
    const binary=fs.readFileSync(path.join(dir,name));
    if(binary.toString('ascii',0,4)!=='glTF'||binary.readUInt32LE(4)!==2||binary.readUInt32LE(8)!==binary.length)
      throw Error('请先完整导出'+name);
    return binary.toString('base64');
  }
  const binary=glb('急先锋.glb');
  const armed=fs.existsSync(path.join(dir,'急先锋·双戟.glb'))?glb('急先锋·双戟.glb'):null;
  const views={front:'正面',quarter:'斜前',side:'侧面',back:'背面',head:'头胸'};
  const labels={...views,armed:'双戟'};
  // BV1151hBVEZm 1920 × 1080。留出轮廓和指尖余量，保留画面内的原片字幕。
  const crops={front:[31,500,6,1000,1044],quarter:[67,480,0,956,1080],back:[114,220,0,1140,1080],head:[72,568,0,944,776],armed:[6,364,0,984,1080]};
  const frames={},time={},ref=path.join(dir,'参考');
  for(const [id,label] of Object.entries(labels)){
    const from=options[id] || options[label] ||
      [label,label+'特写'].flatMap(n=>['png','jpg','jpeg','webp'].map(s=>n+'.'+s)).find(f=>fs.existsSync(path.join(ref,f)));
    if(!from){
      if(!crops[id]) continue;
      const [s,x,y,w,h]=crops[id],source=path.join(ref,s+'.png');
      if(!fs.existsSync(source)) continue;
      const jpeg=execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-i',source,'-vf','crop='+[w,h,x,y].join(':'),'-frames:v','1','-q:v','2','-f','image2pipe','-c:v','mjpeg','-'],{maxBuffer:8*1024*1024,windowsHide:true});
      frames[id]='data:image/jpeg;base64,'+jpeg.toString('base64');
      time[id]=' · '+String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
      continue;
    }
    const ext=path.extname(from).toLowerCase().slice(1);
    if(!['png','jpg','jpeg','webp'].includes(ext)) throw Error('不支持的参考图格式 '+from);
    frames[id]='data:image/'+(ext==='jpg'?'jpeg':ext)+';base64,'+fs.readFileSync(path.resolve(ref,from)).toString('base64');
  }
  const refs=Object.keys(frames);
  if(!refs.length) throw Error('请在「参考」目录放入「正面.png」或在命令行指定 正面=文件名.png');
  const bodyHeight=Number(options.height||8);
  if(!Number.isFinite(bodyHeight)||bodyHeight<0) throw Error('height 需为正数');
  const runtime=esbuild.buildSync({
    stdin:{contents:`
      import * as THREE from 'three';
      import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
      import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
      import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
      const bodyHeight=${bodyHeight};
      (${viewer.toString()})().catch(e=>{
        console.error(e);
        document.getElementById('status').textContent='载入失败。请用支持 WebGL 2 的新版 Chrome 或 Edge 打开，并启用硬件加速。';
      });
    `,resolveDir:__dirname},
    bundle:true,minify:true,write:false,legalComments:'inline',target:'es2021',format:'iife',platform:'browser'
  }).outputFiles[0].text;
  const icon=shape=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${shape}"/></svg>`;
  const cube=icon('m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10');
  const compare=icon('M2 5h20v14H2zM12 3v18M5 15l3-4 1.5 2M15 8l4 2.5v3L15 16');
  const reset=icon('M3 10a9 9 0 1 1 2.5 8.3M3 4v6h6');
  const play=icon('M2 5h20v14H2zM10 9l5 3-5 3z');
  const html=`<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>急先锋 · 三维模型预览</title>
<style>${style}</style>
</head><body>
<header>
  <div class="brand">
    <svg class="mark" aria-hidden="true" viewBox="0 0 44 46">
      <path fill="#19449c" d="M3 10 22 2l19 8v17L22 44 3 27z"/>
      <path fill="#0e2964" d="M3 10 22 13l19-3v17L22 44 3 27z"/>
      <path fill="#fecc31" d="M7 16 20 18v4L15 24 7 21zM37 16 24 18v4L29 24 37 21z"/>
      <path fill="#f8fbff" d="M10 11 15 6h14l5 5zM8 24l8 3 6-2 6 2 8-3-14 15z"/>
      <path fill="#adc9e9" d="m22 25 6 2 8-3-14 15z"/>
    </svg>
    <h1>急先锋</h1><span class="subtitle">三维模型预览</span>
  </div>
  <nav aria-label="显示选项">
    ${armed?`<button id="armed" data-load disabled aria-pressed="false" title="切换站姿与双戟姿态">${icon('M4 20 17 7M7 10l3 7 7 2M12 5l7-2-2 7M3 8l4-3 1 4M16 16l4 4M7 7l4 4')}双戟</button>`:''}
    <button id="compare" data-load disabled aria-pressed="false" title="并排查看视频参考帧">${compare}对照</button>
    <button id="wire" data-load disabled aria-pressed="false" title="叠加网格线框 (W)">${cube}线框</button>
    <button id="reset" data-load disabled aria-label="重置" title="恢复站姿、正面、材质与缩放 (R)">${reset}<span>重置</span></button>
  </nav>
</header>
<main>
  <section aria-label="三维模型">
    <div class="caption"><div class="tags">${cube}正交视图<span id="current">正面</span></div><span id="tris"></span></div>
    <div id="stage">
      <canvas id="model" aria-label="拖动旋转模型，滚轮缩放，右键拖动平移"></canvas>
      <div id="status" role="status">正在载入模型…</div>
    </div>
  </section>
  <section id="reference" aria-label="视频参考帧" hidden>
    <div class="caption">
      <div class="tags" title="BV1151hBVEZm">${play}视频参考帧
        <select id="which" aria-label="选择参考帧" ${refs.length===1?'disabled':''}>
          ${refs.map(id=>`<option value="${id}">${labels[id]}${time[id]||''}</option>`).join('')}
        </select>
      </div>
      <div class="tools">
        <button id="out" aria-label="缩小参考图">−</button>
        <button id="scale" title="还原参考图大小">100%</button>
        <button id="in" aria-label="放大参考图">+</button>
      </div>
    </div>
    <div id="pane" title="单击或滚轮放大，拖动平移"><img draggable="false" id="source" alt="急先锋参考画面"></div>
  </section>
</main>
<footer>
  <div class="angles" role="group" aria-label="预设视角">
    ${Object.entries(views).map(([id,text],i)=>
      `<button data-load disabled id="${id}" data-view="${id}" aria-pressed="false" title="${text}视角 (${i+1})">${text}</button>`).join('\n    ')}
  </div>
  <div class="hints mouse">
    <span>${icon('M5 13a7 7 0 0 0 14 0V9A7 7 0 0 0 5 9v4Zm0-4h14M12 2v7')}拖动旋转</span>
    <span>${icon('M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0zM15 15l6 6M7 10h6m-3-3v6')}滚轮缩放</span>
    <span>${icon('M2 12h20M12 2v20M5 9l-3 3 3 3m14-6 3 3-3 3M9 5l3-3 3 3M9 19l3 3 3-3')}右键平移</span>
  </div>
  <div class="hints touch"><span>单指旋转</span><span>双指缩放与平移</span></div>
</footer>
<script type="application/json" id="frames">${JSON.stringify(frames)}</script>
<script type="application/octet-stream" id="binary">${binary}</script>
${armed?`<script type="application/octet-stream" id="weapons">${armed}</script>`:''}
<script>${runtime.replace(/<\/script/gi,'<\\/script')}</script>
</body></html>`;
  const filename=path.join(dir,'急先锋·模型预览.html');
  fs.writeFileSync(filename,html);
  return filename;
}

if(require.main===module){
  const args=process.argv.slice(2).map(a=>{const i=a.indexOf('=');return i<0?['正面',a]:[a.slice(0,i),a.slice(i+1)]});
  console.log(build(undefined,Object.fromEntries(args)));
}
module.exports=build;

