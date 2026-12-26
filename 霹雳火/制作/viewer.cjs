// 在项目根目录运行 node 霹雳火/制作/viewer.cjs。输出文件可独立拷贝、离线浏览。
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');

function viewer() {
  const $ = id => document.getElementById(id);
  const buttons = [...document.querySelectorAll('[data-view]')];
  const pressed = (button, selected) => button.setAttribute('aria-pressed', String(selected));
  const clamp = THREE.MathUtils.clamp;
  const directions = { front:[0,0], quarter:[-29,12], side:[-90,0], back:[180,0], head:[-7,16] };
  let active='quarter', manual=false, wire=false, armed=false;

  // Each reference carries the coordinates of the relevant area in the uncropped original.
  function references() {
    const frames=JSON.parse($('frames').textContent);
    $('frames').remove();
    const pane=$('pane'), img=$('source'), panel=$('reference');
    const points=new Map();
    let scale=1, x=0, y=0, drag=null, frame, auto=true;
    function update() {
      if (panel.hidden) return;
      const maxX=Math.max(0,(img.clientWidth*scale-pane.clientWidth)/2);
      const maxY=Math.max(0,(img.clientHeight*scale-pane.clientHeight)/2);
      x=clamp(x,-maxX,maxX); y=clamp(y,-maxY,maxY);
      img.style.transform='translate(-50%,-50%) translate('+x+'px,'+y+'px) scale('+scale+')';
      $('scale').textContent=Math.round(scale*100)+'%';
      $('minus').disabled=scale<=1;
      $('plus').disabled=scale>=12;
      pane.style.cursor=scale>1?'grab':'zoom-in';
    }
    function reset() {
      if (panel.hidden || !frame || !img.clientHeight || !img.complete) return;
      const [u,v,w,h]=frame.crop;
      scale=clamp(Math.min(pane.clientWidth/(img.clientWidth*w),pane.clientHeight/(img.clientHeight*h)),1,12);
      x=(.5-u)*img.clientWidth*scale; y=(.5-v)*img.clientHeight*scale;
      auto=true;
      update();
    }
    function show() {
      if (panel.hidden) return;
      const key=armed && ['front','quarter'].includes(active) ? 'armed' : active;
      const next=frames[key] || frames.front;
      points.clear(); drag=null;
      $('time').textContent=next.label;
      if(frame===next) return reset();
      frame=next;
      img.alt=next.alt;
      img.src=next.url;
      auto=true;
      if (img.complete) reset();
    }
    function zoom(value,ox=0,oy=0,ax=ox,ay=oy) {
      const next=clamp(value,1,12);
      x=ax+(x-ox)*next/scale; y=ay+(y-oy)*next/scale;
      scale=next; auto=false;
      update();
    }
    const relative=e=>{
      const r=pane.getBoundingClientRect();
      return [e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2];
    };
    function gesture() {
      const [a,b]=[...points.values()];
      return a && (b ? [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))]
                     : [a[0],a[1],1]);
    }
    $('minus').onclick=()=>zoom(scale/1.35);
    $('plus').onclick=()=>zoom(scale*1.35);
    $('scale').onclick=()=>zoom(1);
    $('fitRef').onclick=reset;
    pane.onwheel=e=>{
      e.preventDefault();
      zoom(scale*Math.exp(-e.deltaY*.0018),...relative(e));
    };
    pane.onpointerdown=e=>{
      if(e.button!==0 || points.size>=2) return;
      pane.setPointerCapture(e.pointerId);
      points.set(e.pointerId,relative(e)); drag=gesture();
    };
    pane.onpointermove=e=>{
      if(!points.has(e.pointerId) || !drag) return;
      points.set(e.pointerId,relative(e));
      const next=gesture();
      zoom(scale*next[2]/drag[2],drag[0],drag[1],next[0],next[1]);
      drag=next;
    };
    pane.onpointerup=pane.onpointercancel=pane.onlostpointercapture=e=>{
      points.delete(e.pointerId); drag=gesture();
    };
    pane.ondblclick=e=>scale<=1.01 ? zoom(2,...relative(e)) : zoom(1);
    img.onload=reset;
    new ResizeObserver(()=>auto ? reset() : update()).observe(pane);
    return show;
  }

  // Compute silhouettes from actual vertices once, excluding the detachable blade from body views.
  function measure(model,weapon) {
    const sets=[[],[]], count=[0,0], materials=new Set();
    const inside=new Set(), bounds=new THREE.Box3();
    weapon.traverse(o=>inside.add(o));
    model.updateMatrixWorld(true);
    model.traverse(node=>{
      if(!node.isMesh) return;
      const geom=node.geometry, tool=+inside.has(node);
      const points=geom.attributes.position.clone().applyMatrix4(node.matrixWorld);
      sets[tool].push(points);
      if(!tool) bounds.union(new THREE.Box3().setFromBufferAttribute(points));
      count[tool]+=(geom.index?.count || points.count)/3;
      for(const m of [].concat(node.material)) materials.add(m);
    });
    if(bounds.isEmpty() || !count[1]) throw Error('模型或武器中缺少网格');
    const center=bounds.getCenter(new THREE.Vector3());
    const h=bounds.max.y-bounds.min.y;
    const feet=[new THREE.Box3(),new THREE.Box3()], views={};
    const p=new THREE.Vector3();
    for(const data of sets[0]) for(let i=0;i<data.count;i++) {
      p.fromBufferAttribute(data,i);
      if(p.y<bounds.min.y+h*.09) feet[+(p.x>=center.x)].expandByPoint(p);
    }
    function fit(key,armed) {
      const view=key+Number(armed);
      if(views[view]) return views[view];
      const [yaw,pitch]=directions[key].map(THREE.MathUtils.degToRad);
      const dir=new THREE.Vector3().setFromSphericalCoords(1,Math.PI/2-pitch,yaw);
      const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
      const up=new THREE.Vector3().crossVectors(dir,right);
      if(key==='head') {
        const target=center.clone();
        target.y=bounds.min.y+.817*h;
        target.z+=.082*h;
        return views[view]={target,dir,w:h*.49,h:h*.426};
      }
      const b=new THREE.Box3(), v=new THREE.Vector3();
      for(const data of (armed ? sets[0].concat(sets[1]) : sets[0])) {
        for(let i=0;i<data.count;i++) {
          p.fromBufferAttribute(data,i);
          b.expandByPoint(v.set(p.dot(right),p.dot(up),p.dot(dir)));
        }
      }
      const mid=b.getCenter(v);
      const target=right.multiplyScalar(mid.x).addScaledVector(up,mid.y).addScaledVector(dir,mid.z);
      return views[view]={target,dir,w:b.max.x-b.min.x,h:b.max.y-b.min.y};
    }
    return {count,materials,h,feet,fit};
  }

  function grounding(feet,h) {
    const floor=new THREE.Group();
    const map=document.createElement('canvas'); map.width=map.height=128;
    const ctx=map.getContext('2d'), gradient=ctx.createRadialGradient(64,64,0,64,64,64);
    gradient.addColorStop(0,'rgba(13,25,43,.38)');
    gradient.addColorStop(.39,'rgba(13,25,43,.21)');
    gradient.addColorStop(1,'rgba(13,25,43,0)');
    ctx.fillStyle=gradient; ctx.fillRect(0,0,128,128);
    const mat=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(map),transparent:true,depthWrite:false,toneMapped:false});
    for(const foot of feet) {
      if(foot.isEmpty()) continue;
      const dims=foot.getSize(new THREE.Vector3());
      const plane=new THREE.Mesh(new THREE.PlaneGeometry(Math.max(h*.18,dims.x)*1.85,Math.max(h*.16,dims.z)*1.8),mat);
      plane.rotation.x=-Math.PI/2;
      foot.getCenter(plane.position);
      plane.position.y=foot.min.y-.001;
      floor.add(plane);
    }
    return floor;
  }

  async function display() {
    const canvas=$('model'), stage=$('stage');
    const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
    renderer.autoClear=false;
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.NeutralToneMapping;
    renderer.toneMappingExposure=.79;
    const scene=new THREE.Scene(), room=new RoomEnvironment();
    const pmrem=new THREE.PMREMGenerator(renderer);
    scene.environment=pmrem.fromScene(room,.04).texture;
    scene.environmentIntensity=.74;
    room.dispose(); pmrem.dispose();
    scene.add(new THREE.HemisphereLight(0xeaf4ff,0xffead9,.67));
    for(const [x,y,z,energy,color] of [
      [-4,7,5,1.92,0xfff6ed], [6,2,4,.72,0xe0edff], [1,4,-5,2.35,0xe9f6ff]
    ]) {
      const lamp=new THREE.DirectionalLight(color,energy);
      lamp.position.set(x,y,z); scene.add(lamp);
    }
    const raw=$('binary').textContent.trim();
    $('binary').remove();
    const bytes=Uint8Array.fromBase64 ? Uint8Array.fromBase64(raw)
      : Uint8Array.from(atob(raw),c=>c.charCodeAt(0));
    const {scene:model}=await new GLTFLoader().parseAsync(bytes.buffer,'');
    const blade=model.getObjectByName('Weapon');
    if(!blade) throw Error('缺少 Weapon 武器组');
    const {count,materials,h,feet,fit}=measure(model,blade);
    const floor=grounding(feet,h);
    scene.add(model,floor);
    const camera=new THREE.OrthographicCamera(-1,1,1,-1,h/1000,h*20);
    const orbit=new OrbitControls(camera,canvas);
    orbit.minZoom=.24; orbit.maxZoom=18;
    orbit.zoomToCursor=true; orbit.rotateSpeed=.79; orbit.zoomSpeed=1.13;
    orbit.screenSpacePanning=true;
    const edges=new THREE.MeshBasicMaterial({
      wireframe:true,color:0x102131,transparent:true,opacity:.51,depthWrite:false
    });
    let requested=false, aspect=1, span=h;
    function render() {
      requested=false;
      renderer.clear();
      renderer.render(scene,camera);
      if(wire) {
        floor.visible=false;
        scene.overrideMaterial=edges;
        renderer.render(scene,camera);
        scene.overrideMaterial=null;
        floor.visible=true;
      }
    }
    function invalidate() {
      if(!requested) { requested=true; requestAnimationFrame(render); }
    }
    function projection() {
      camera.left=-span*aspect/2; camera.right=-camera.left;
      camera.top=span/2; camera.bottom=-camera.top;
      camera.updateProjectionMatrix();
      invalidate();
    }
    const ref=references();
    function select(key) {
      active=key; manual=false;
      for(const b of buttons) pressed(b,b.dataset.view===key);
      const frame=fit(key,armed);
      span=Math.max(frame.h,frame.w/aspect)*(key==='head'?1.025:1.085);
      camera.position.copy(frame.target).addScaledVector(frame.dir,4*h);
      camera.zoom=1;
      orbit.target.copy(frame.target);
      projection(); orbit.update();
      ref();
    }
    function resize() {
      const w=Math.max(1,stage.clientWidth), height=Math.max(1,stage.clientHeight);
      aspect=w/height;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
      renderer.setSize(w,height,false);
      if(manual) projection(); else select(active);
    }
    function showBlade(value) {
      armed=value;
      blade.visible=armed;
      pressed($('sword'),armed);
      $('tris').textContent=(count[0]+(armed ? count[1]:0)).toLocaleString('zh-CN')+' 三角面';
    }
    showBlade(false);
    orbit.addEventListener('change',invalidate);
    orbit.addEventListener('start',()=>{
      manual=true;
      for(const b of buttons) pressed(b,false);
    });
    for(const b of buttons) b.onclick=()=>select(b.dataset.view);
    $('sword').onclick=()=>{
      showBlade(!armed);
      select(armed?'front':active);
    };
    $('wire').onclick=()=>{
      wire=!wire;
      pressed($('wire'),wire);
      for(const mat of materials) {
        mat.polygonOffset=wire;
        mat.polygonOffsetFactor=1; mat.polygonOffsetUnits=1;
      }
      invalidate();
    };
    $('compare').onclick=()=>{
      const panel=$('reference');
      panel.hidden=!panel.hidden;
      pressed($('compare'),!panel.hidden);
      if(!panel.hidden) manual=false;
      resize();
    };
    $('reset').onclick=()=>select(armed?'front':'quarter');
    canvas.ondblclick=()=>select(active);
    document.addEventListener('keydown',e=>{
      if(e.ctrlKey||e.altKey||e.metaKey||e.repeat) return;
      if(e.key==='Escape' && !$('reference').hidden) $('compare').click();
      if(/^[1-5]$/.test(e.key)) buttons[Number(e.key)-1].click();
      const id={w:'wire',b:'sword',c:'compare',r:'reset'}[e.key.toLowerCase()];
      if(id) $(id).click();
    });
    resize(); render();
    new ResizeObserver(resize).observe(stage);
    $('status').hidden=true;
    for(const button of document.querySelectorAll('[data-load]')) button.disabled=false;
  }
  display().catch(error=>{
    console.error(error);
    $('status').textContent='无法显示三维模型。请使用支持 WebGL 2 的浏览器并开启硬件加速。';
  });
}

function build(dir=path.resolve(__dirname,'..')) {
  const file=fs.readFileSync(path.join(dir,'霹雳火.glb'));
  if(file.toString('ascii',0,4)!=='glTF' || file.readUInt32LE(4)!==2 || file.readUInt32LE(8)!==file.length)
    throw Error('请先完整导出霹雳火.glb');
  const graph=JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)));
  if(!graph.nodes.some(o=>o.name==='Weapon')) throw Error('请检查武器组名称');
  const frames={};
  for(const [key,view,sec,crop] of [
    ['front','正面','1.6',[.494,.49,.986,.804]],
    ['quarter','斜前','2.5',[.557,.49,.842,.782]],
    ['side','侧面','3.5',[.481,.424,.585,.794]],
    ['back','背面','47.6',[.499,.504,.992,.787]],
    ['head','头胸','25',[.584,.327,.603,.403]],
    ['armed','持刀','12.6',[.54,.444,.952,.918]]
  ]) {
    const img=fs.readFileSync(path.join(dir,'参考',sec+'.jpg'));
    frames[key]={alt:'原视频 '+sec+' 秒 · '+view,label:'00:'+sec.padStart(4,'0').replace(/^0025$/,'25.0'),
      crop,url:'data:image/jpeg;base64,'+img.toString('base64')};
  }
  const runtime=esbuild.buildSync({
    stdin:{contents:`
      import * as THREE from 'three';
      import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
      import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
      import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
      (${viewer.toString()})();
    `, resolveDir:__dirname},
    bundle:true, minify:true, write:false, legalComments:'inline', target:'es2021',
    format:'iife',platform:'browser'
  }).outputFiles[0].text;
  const icon=path=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
  const cube=icon('M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10');
  const compare=icon('M11 3v18M7 5H3v14h4m8-14h6v14h-6');
  const reset=icon('M3 10a9 9 0 1 1 2.5 8.3M3 4v6h6');
  const weapon=icon('M2 22 14 10m-3 0 3 3m0-3-1-6 9-2-2 9-3-3-3 2M3 18l3 3');
  const wire=icon('M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10M3 7l9 15 9-15H3');
  const film=icon('M2 5h20v14H2zM10 9v6l5-3z');
  const html=`<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>霹雳火 · 三维模型预览</title>
<style>
*{box-sizing:border-box}[hidden]{display:none!important}
:root{--ink:#1b2635;--muted:#5a6c7c;--edge:#cdd5dc;--red:#bc2b21;--bar:#fbfcfd}
body{height:100vh;height:100dvh;overflow:hidden;margin:0;background:#e2e7ec;color:var(--ink);font:14px/1.4 "Microsoft YaHei UI","PingFang SC",sans-serif;display:grid;grid-template-rows:auto minmax(0,1fr) auto;user-select:none}
header,nav,.identity,button,footer,.views,.legend,.legend span,.caption,.tools,.label{display:flex;align-items:center}
header,footer{justify-content:space-between;gap:10px;background:var(--bar);padding:0 clamp(14px,3.2vw,62px)}
header{min-height:74px;border-bottom:1px solid var(--edge)}
.identity{gap:12px;white-space:nowrap}.mark{width:36px;height:40px}
h1{margin:0;font-size:24px;letter-spacing:.09em;font-weight:800}
.subtitle{padding-inline-start:17px;border-left:1px solid var(--edge);color:var(--muted);font-size:13px;letter-spacing:.08em}
button{justify-content:center;gap:7px;cursor:pointer;white-space:nowrap;color:inherit;font:inherit;padding:0 15px;height:38px;background:transparent;border-radius:7px;border:1px solid transparent}
button:disabled{opacity:.45;cursor:default}
button:enabled:hover{background:#e7edf2}
button:focus-visible{outline:3px solid #ee8567;outline-offset:2px}
button svg,.label svg,.legend svg{width:18px;height:18px;flex:none}
nav{gap:8px}nav button,.tools{background:#fff;border:1px solid var(--edge)}
nav button[aria-pressed=true]{color:var(--red);border-color:#dd897b;background:#fff1ee}
nav button[aria-pressed=true]:enabled:hover{background:#ffe4df}
#reset{padding-inline:10px}
main{display:flex;min-height:0;min-width:0}
section{flex:1;min-width:0;min-height:0;display:grid;grid-template-rows:46px minmax(0,1fr) 17px;overflow:hidden;background:radial-gradient(ellipse at 48% 37%,#f9fbfc,#e1e8ef 54%,#c5d0db)}
.caption{align-self:end;justify-content:space-between;gap:8px;padding:0 clamp(16px,2.4vw,52px);height:30px;color:#495c6f;font-size:12px}
.label{gap:7px;font-weight:550;letter-spacing:.05em;white-space:nowrap}.label svg{width:16px;height:16px}
#tris,#time,#scale{font:12px/1 Consolas,monospace;letter-spacing:.03em;font-variant-numeric:tabular-nums}
#time{color:#5a6372;border-left:1px solid #abb7c2;margin-left:3px;padding-left:10px}
#stage,#pane{position:relative;min-height:0;min-width:0;display:grid;place-items:center;touch-action:none}
#model{position:absolute;inset:0;display:block;width:100%;height:100%;outline:none;cursor:grab}
#model:active,#pane:active{cursor:grabbing!important}
#status{position:absolute;max-width:90%;text-align:center;line-height:1.8}
#reference{background:#e7ebef;border-left:1px solid #bdc9d5}
#pane{margin:14px 18px 3px;overflow:hidden;border-radius:4px}
#source{position:absolute;left:50%;top:50%;max-width:100%;max-height:100%;pointer-events:none}
.tools{border-radius:6px;overflow:hidden}
.tools button{height:29px;min-width:29px;border-radius:0;padding:0 8px;font-size:17px}
.tools button svg{width:15px}
#fitRef{border-left-color:var(--edge)}
footer{min-height:76px;border-top:1px solid var(--edge);padding-bottom:env(safe-area-inset-bottom)}
.views{gap:3px}
.views button{font-weight:550;min-width:72px}
.views button[aria-pressed=true]{color:white;background:var(--red)}
.views button[aria-pressed=true]:enabled:hover{background:#a82319}
.legend{gap:22px;color:var(--muted);font-size:12px;white-space:nowrap}
.legend span{gap:6px}.legend svg{width:16px;height:16px}
.touch{display:none}
@media(pointer:coarse){.mouse{display:none}.touch{display:flex}}
@media(max-width:830px){.legend,.subtitle{display:none}header{min-height:60px}footer{justify-content:center;min-height:62px}.caption{align-self:center}section{grid-template-rows:42px minmax(0,1fr) 10px}}
@media(max-width:730px) and (orientation:portrait){main{flex-direction:column}#reference{border-left:0;border-top:1px solid #bdc9d5;flex:.93}}
@media(max-width:610px){
 header{min-height:55px}h1{font-size:19px}.identity{gap:7px}.mark{width:28px;height:30px}
 nav{gap:5px}nav button,#reset{height:34px;padding:0 9px;font-size:13px;gap:5px}
 .views{width:100%}.views button{flex:1;min-width:0;height:35px;padding:0;font-size:13px}
 section{grid-template-rows:35px minmax(0,1fr) 5px}
 .caption{height:26px;font-size:11px;padding-inline:13px}#tris,#time{font-size:11px}
 #pane{margin:3px 10px}.tools button{height:25px;min-width:26px;padding:0 6px}
}
@media(max-height:560px){header{min-height:48px}footer{min-height:48px}section{grid-template-rows:32px minmax(0,1fr) 3px}button{height:32px}.caption{align-self:center}#pane{margin:3px 10px}.tools button{height:23px}}
@media(max-width:485px){nav button:not(#reset) svg,.long{display:none}nav button{padding:0 10px}}
@media(max-width:365px){header,footer{padding-inline:8px}nav button,#reset{padding:0 7px}.mark{display:none}}
</style>
</head>
<body>
<header>
  <div class="identity">
    <svg class="mark" aria-hidden="true" viewBox="0 0 40 45">
      <path fill="#c82f24" d="M19 1c5 11-8 13-6 22 5-2 7-7 7-7 0 6-2 8-4 11 8-2 12-9 11-16 14 13 10 28-7 33C3 40-1 26 9 15c0 3 1 4 2 4C8 12 17 9 19 1Z"/>
      <path fill="#ffac32" d="M20 40c-9-3-10-9-9-13 2 8 13 5 18-6 2 6 0 15-9 19Z"/>
    </svg>
    <h1>霹雳火</h1><span class="subtitle">机车族　/　时光之城守将</span>
  </div>
  <nav aria-label="显示选项">
    <button id="sword" data-load disabled aria-pressed="false" title="显示或隐藏长刀 (B)">${weapon}长刀</button>
    <button id="wire" data-load disabled aria-pressed="false" title="叠加网格线框 (W)">${wire}线框</button>
    <button id="compare" data-load disabled aria-pressed="false" title="按当前视角对照原视频 (C)">${compare}<span><span class="long">视频</span>对照</span></button>
    <button id="reset" data-load disabled aria-label="重置视角" title="重置视角与参考图缩放 (R)">${reset}</button>
  </nav>
</header>
<main>
  <section aria-label="三维模型">
    <div class="caption"><div class="label">${cube}三维模型</div><span id="tris"></span></div>
    <div id="stage"><canvas id="model" aria-label="单指拖动旋转，双指平移缩放，也可用鼠标右键平移和滚轮缩放"></canvas>
      <div id="status" role="status">正在载入霹雳火…</div>
    </div>
  </section>
  <section id="reference" aria-label="原视频画面" hidden>
    <div class="caption">
      <div class="label" title="时光再现机 · BV1x7TvzVEcs">${film}视频参考帧<span id="time"></span></div>
      <div class="tools">
        <button id="minus" aria-label="缩小参考图">−</button>
        <button id="scale" title="显示完整视频帧">100%</button>
        <button id="plus" aria-label="放大参考图">+</button>
        <button id="fitRef" aria-label="恢复参考图构图" title="恢复参考图构图">${reset}</button>
      </div>
    </div>
    <div id="pane" title="滚轮缩放，拖动平移，双击显示完整画面"><img draggable="false" id="source" alt=""></div>
  </section>
</main>
<footer>
  <div class="views" role="group" aria-label="预设视角">
    ${[['front','正面'],['quarter','斜前'],['side','侧面'],['back','背面'],['head','头胸']].map(([id,title],i)=>
      `<button data-load disabled id="${id}" data-view="${id}" aria-pressed="false" title="${title}视角 (${i+1})">${title}</button>`).join('')}
  </div>
  <div class="legend mouse">
    <span>${icon('M5 13a7 7 0 0 0 14 0V9A7 7 0 0 0 5 9v4Zm0-4h14m-7-7v7M8 6l1 1 1-1')}拖动旋转</span>
    <span>${icon('M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6M7 10h6m-3-3v6')}滚轮缩放</span>
    <span>${icon('M2 12h20M12 2v20M5 9l-3 3 3 3m14-6 3 3-3 3M9 5l3-3 3 3M9 19l3 3 3-3')}右键平移</span>
  </div>
  <div class="legend touch">单指旋转　双指缩放和平移</div>
</footer>
<script type="application/octet-stream" id="binary">${file.toString('base64')}</script>
<script type="application/json" id="frames">${JSON.stringify(frames)}</script>
<script>${runtime.replace(/<\/script/gi,'<\\/script')}</script>
</body></html>
<!--
${fs.readFileSync(path.join(__dirname,'../../node_modules/three/LICENSE'),'utf8')}
-->`;
  const output=path.join(dir,'霹雳火·模型预览.html');
  fs.writeFileSync(output,html);
  return output;
}

if(require.main===module) console.log(build());
module.exports=build;
