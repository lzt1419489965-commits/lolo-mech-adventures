// 在项目内运行 node 冲击波/制作/viewer.cjs。成品 HTML 可独立移动和离线打开。
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');

function viewer() {
  const $ = id => document.getElementById(id);
  const canvas = $('model');
  const holder = $('stage');
  const buttons = [...document.querySelectorAll('[data-view]')];
  const pressed = (button, on) => button.setAttribute('aria-pressed', String(on));
  const clamp = THREE.MathUtils.clamp;
  const status = $('status');
  const selected = { front:[0,0], quarter:[27,9], side:[90,0], back:[180,0], head:[8,3] };
  let active='quarter', lines=false, requested=false;

  function setupReference() {
    const ref = $('reference'), source = $('source'), pane = $('pane');
    if (!source) return;
    let scale=1, x=0, y=0, drag=null;
    const move = () => {
      const w=source.clientWidth, h=source.clientHeight;
      const maxX=Math.max(0,(w*scale-pane.clientWidth)/2);
      const maxY=Math.max(0,(h*scale-pane.clientHeight)/2);
      x=clamp(x,-maxX,maxX);
      y=clamp(y,-maxY,maxY);
      source.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')';
      $('scale').textContent=Math.round(scale*100)+'%';
      $('out').disabled=scale<=1;
      $('in').disabled=scale>=12;
      pane.style.cursor=scale>1 ? 'grab' : 'zoom-in';
    };
    function magnify(value,dx=0,dy=0) {
      const next=clamp(value,1,12);
      x=dx+(x-dx)*next/scale;
      y=dy+(y-dy)*next/scale;
      scale=next;
      move();
    }
    function anchor(event) {
      const rect=pane.getBoundingClientRect();
      return [event.clientX-rect.x-rect.width/2,event.clientY-rect.y-rect.height/2];
    }
    $('compare').onclick = () => {
      ref.hidden = !ref.hidden;
      pressed($('compare'),!ref.hidden);
      if (!ref.hidden) {
        magnify(1);
        $('front').click();
      }
    };
    $('out').onclick=()=>magnify(scale/1.4);
    $('in').onclick=()=>magnify(scale*1.4);
    $('scale').onclick=()=>magnify(1);
    pane.onwheel = e => {
      e.preventDefault();
      magnify(scale*Math.exp(-e.deltaY*.0018),...anchor(e));
    };
    pane.onpointerdown = e => {
      if (!e.isPrimary || e.button!==0) return;
      pane.setPointerCapture(e.pointerId);
      drag=[e.clientX,e.clientY,x,y];
    };
    pane.onpointermove = e => {
      if (!drag || !e.isPrimary) return;
      x=drag[2]+e.clientX-drag[0]; y=drag[3]+e.clientY-drag[1];
      move();
    };
    pane.onpointerup = e => {
      if (!drag || !e.isPrimary) return;
      if (scale===1 && Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<5) magnify(2,...anchor(e));
      drag=null;
    };
    pane.onpointercancel=()=>{drag=null};
    source.onload=move;
    new ResizeObserver(move).observe(pane);
  }

  async function display() {
    const renderer = new THREE.WebGLRenderer({canvas, alpha:true, antialias:true});
    renderer.autoClear = false;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = .765;
    const scene = new THREE.Scene();
    const room = new RoomEnvironment(), pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(room,.04).texture;
    scene.environmentIntensity = .78;
    room.dispose(); pmrem.dispose();
    scene.add(new THREE.HemisphereLight(0xe7f2ff,0xf3e8df,.65));
    for(const [x,y,z,energy,color] of [
      [-4,7,5,1.85,0xfff9f2], [6,2,4,.68,0xdfedff], [1,4,-5,2.2,0xf1f7ff]
    ]) {
      const light = new THREE.DirectionalLight(color,energy);
      light.position.set(x,y,z);
      scene.add(light);
    }
    const materials=new Set();
    async function load(id) {
      const data=$(id);
      const base64=data.textContent.trim();
      const bytes=Uint8Array.fromBase64 ? Uint8Array.fromBase64(base64)
        : Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
      data.remove();
      const gltf=await new GLTFLoader().parseAsync(bytes.buffer,'');
      const model=gltf.scene;
      model.updateMatrixWorld(true);
      const whole=new THREE.Box3().setFromObject(model,true);
      const size=whole.getSize(new THREE.Vector3());
      const center=whole.getCenter(new THREE.Vector3());
      if (!(size.length()>0)) throw new Error('模型中没有可见网格');
      const head=new THREE.Box3(), meshes=[], weapon=[], body=new THREE.Box3();
      const armament=/武器|战锤|双锤|锤柄|锤头|手锤|巨锤|weapon|hammer/i;
      const helmet=/头部|头盔|头雕|头甲|面甲|面罩|眼罩|头饰|头颅|头顶|helmet|visor|^head/i;
      const matches=(node,test)=>{
        for(let obj=node;obj&&obj!==model;obj=obj.parent)
          if(test.test(obj.name)) return true;
        return false;
      };
      model.traverse(node=>{
        if (!node.isMesh) return;
        meshes.push(node);
        const g=node.geometry;
        if (!g.boundingBox) g.computeBoundingBox();
        const bounds=g.boundingBox.clone().applyMatrix4(node.matrixWorld);
        if(matches(node,armament)) weapon.push(node);
        else{
          body.union(bounds);
          if(matches(node,helmet)) head.union(bounds);
        }
        for(const m of [].concat(node.material)) materials.add(m);
      });
      if(body.isEmpty()) throw Error('主体模型缺失');
      const headSize=head.getSize(new THREE.Vector3());
      const bodySize=body.getSize(new THREE.Vector3());
      const validHead=headSize.y>size.y*.025 && headSize.y<size.y*.36;
      const focus=validHead ? head.getCenter(new THREE.Vector3()) :
        new THREE.Vector3(0,body.max.y-bodySize.y*.085,body.min.z+bodySize.z*.53);
      return {model,meshes,weapon,size,center,bodySize,body,focus,headSize,validHead};
    }
    const pose=await load('binary');
    scene.add(pose.model);
    function describe() {
      const visible=pose.meshes.filter(n=>n.visible);
      const count=visible.reduce((total,{geometry:g})=>total+(g.index?.count||g.attributes.position.count)/3,0);
      $('tris').textContent=Math.round(count).toLocaleString('zh-CN')+' 三角面';
    }
    describe();
    const radius=pose.size.length()*.5;
    const camera=new THREE.OrthographicCamera(-1,1,1,-1,radius/1000,12*radius);
    const orbit=new OrbitControls(camera,canvas);
    orbit.minZoom=.25;
    orbit.maxZoom=24;
    orbit.zoomToCursor=true;
    orbit.rotateSpeed=.76;
    orbit.zoomSpeed=1.15;
    orbit.screenSpacePanning=true;
    const edges=new THREE.MeshBasicMaterial({
      wireframe:true, color:0x082821, transparent:true, opacity:.59, depthWrite:false
    });
    function render() {
      requested=false;
      renderer.clear();
      renderer.render(scene,camera);
      if(lines){
        scene.overrideMaterial=edges;
        renderer.render(scene,camera);
        scene.overrideMaterial=null;
      }
    }
    function invalidate() {
      if (!requested) {requested=true; requestAnimationFrame(render)}
    }
    let width=0, height=0, span=pose.size.y, manual=false;
    function dimensions() {
      const aspect=width/height;
      camera.left=-span*aspect/2; camera.right=-camera.left;
      camera.top=span/2; camera.bottom=-span/2;
      camera.updateProjectionMatrix();
      invalidate();
    }
    function select(view) {
      const {focus,meshes,center,headSize,validHead,bodySize:size}=pose;
      manual=false;
      active=view;
      $('angle').textContent=$(view).textContent;
      for(const b of buttons) pressed(b,b.dataset.view===view);
      const [yaw,pitch]=selected[view].map(THREE.MathUtils.degToRad);
      const direction=new THREE.Vector3().setFromSphericalCoords(1,Math.PI/2-pitch,yaw);
      const target=view==='head'?focus.clone():center.clone();
      camera.position.copy(target).addScaledVector(direction,radius*4);
      camera.lookAt(target);
      camera.updateMatrixWorld();
      const aspect=width/height;
      if(view==='head') {
        span=validHead ? Math.max(size.y*.235, headSize.y*1.65, Math.max(size.y*.26,headSize.x*1.4)/aspect)
          : Math.max(size.y*.315,size.y*.32/aspect);
      } else {
        const bounds=new THREE.Box3(), transform=new THREE.Matrix4();
        for(const node of meshes) {
          if(!node.visible) continue;
          transform.multiplyMatrices(camera.matrixWorldInverse,node.matrixWorld);
          bounds.union(node.geometry.boundingBox.clone().applyMatrix4(transform));
        }
        const projected=bounds.getSize(new THREE.Vector3());
        const shift=bounds.getCenter(new THREE.Vector3());
        shift.z=0;
        shift.applyQuaternion(camera.quaternion);
        target.add(shift); camera.position.add(shift);
        span=Math.max(projected.y,projected.x/aspect)*1.08;
      }
      orbit.target.copy(target);
      camera.zoom=1;
      dimensions();
      orbit.update();
    }
    function resize() {
      width=Math.max(1,holder.clientWidth);
      height=Math.max(1,holder.clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
      renderer.setSize(width,height,false);
      if(manual) dimensions(); else select(active);
    }
    orbit.addEventListener('change',invalidate);
    orbit.addEventListener('start',()=>{
      manual=true;
      $('angle').textContent='自由视角';
      for(const b of buttons) pressed(b,false);
    });
    for(const b of buttons) b.onclick=()=>select(b.dataset.view);
    $('wire').onclick=()=>{
      lines=!lines;
      pressed($('wire'),lines);
      for(const material of materials) {
        material.polygonOffset=lines;
        material.polygonOffsetFactor=1;
        material.polygonOffsetUnits=1;
      }
      invalidate();
    };
    const reset=()=>{select($('reference')?.hidden===false?'front':'quarter'); $('scale')?.click()};
    $('reset').onclick=reset;
    canvas.ondblclick=reset;
    document.addEventListener('keydown',e=>{
      if(e.ctrlKey||e.altKey||e.metaKey||e.repeat) return;
      if(e.key==='Escape' && $('reference') && !$('reference').hidden) $('compare').click();
      if('12345'.includes(e.key)) buttons[Number(e.key)-1]?.click();
      if (e.key.toLowerCase()==='w') $('wire').click();
      if (e.key.toLowerCase()==='r') reset();
      if (e.key.toLowerCase()==='c') $('compare')?.click();
      if (e.key.toLowerCase()==='h' && pose.weapon.length) $('weapon').click();
    });
    $('weapon').hidden=!pose.weapon.length;
    if(pose.weapon.length) $('weapon').onclick=()=>{
      const show=!pose.weapon[0].visible;
      for(const node of pose.weapon) node.visible=show;
      pressed($('weapon'), show);
      describe();
      if(manual) invalidate(); else select(active);
    };
    setupReference();
    resize(); render();
    status.hidden=true;
    new ResizeObserver(resize).observe(holder);
    for(const button of document.querySelectorAll('[data-load]')) button.disabled=false;
  }
  display().catch(error=>{
    console.error(error);
    status.textContent='模型暂时无法显示。请使用开启硬件加速的新版 Chrome 或 Edge 打开。';
  });
}

function build(dir=path.resolve(__dirname,'..')) {
  function readGLB(name) {
    const binary=fs.readFileSync(path.join(dir,name));
    if(binary.toString('ascii',0,4)!=='glTF' || binary.readUInt32LE(4)!==2 ||
       binary.readUInt32LE(8)!==binary.length) throw Error('请先完整导出'+name);
    return binary.toString('base64');
  }
  const binary=readGLB('冲击波.glb');
  const reference=path.join(dir,'参考','正面.png');
  const hasRef=fs.existsSync(reference);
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
  const icon = body=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const compare=icon('<rect x="2.5" y="4" width="19" height="16" rx="2"/><path d="M12 4v16m-7-4 3.5-5 3.5 4m3-8 3 2v6l-3 2"/>');
  const cube=icon('<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10"/>');
  const reset=icon('<path d="M3 10a9 9 0 1 1 2.5 8.3M3 4v6h6"/>');
  const play=icon('<rect x="2" y="4.5" width="20" height="15" rx="2"/><path d="m10 9 5 3-5 3z"/>');
  const html=`<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>冲击波 · 三维模型预览</title>
<style>
*{box-sizing:border-box} [hidden]{display:none!important}
:root{--ink:#192e42;--blue:#1b57bc;--edge:#c4cfd8;--bar:#f9fafb}
body{margin:0;height:100vh;height:100dvh;background:#e2e7ea;color:var(--ink);font:14px/1.35 "Microsoft YaHei UI","PingFang SC",sans-serif;display:grid;grid-template-rows:auto minmax(0,1fr) auto;overflow:hidden;user-select:none}
header,nav,footer,.brand,button,.caption,.tools,.label{display:flex;align-items:center}
header,footer{background:var(--bar);padding:0 clamp(14px,3.1vw,55px)}
header{justify-content:space-between;min-height:72px;border-bottom:1px solid var(--edge);gap:8px}
.brand{gap:13px}.mark{width:42px;height:32px}h1{font-size:23px;font-weight:750;letter-spacing:.1em;margin:0;white-space:nowrap}
.subtitle{border-left:1px solid var(--edge);padding:1px 0 1px 16px;font-weight:500;color:#546779;letter-spacing:.08em}
button{background:transparent;color:inherit;border:1px solid transparent;cursor:pointer;font:inherit;justify-content:center;gap:7px;padding:0 15px;height:38px;border-radius:7px;white-space:nowrap}
button svg,.label svg{width:18px;height:18px;flex:none}
button:disabled{opacity:.45;cursor:default}
button:hover:enabled{background:#e8edf2}
button:focus-visible{outline:3px solid #659eff;outline-offset:2px}
button[aria-pressed=true]{background:#1d3b58;color:white}
button[aria-pressed=true]:hover:enabled{background:#254a70}
nav{gap:8px}nav button,.tools{border:1px solid var(--edge);background:#fff}
nav button[aria-pressed=true]{border-color:#1d3b58}
main{display:flex;min-height:0;min-width:0}
section{position:relative;min-width:0;min-height:0;flex:1;overflow:hidden;display:grid;grid-template-rows:40px 1fr 14px;background:radial-gradient(ellipse at 47% 40%,#e6eef4 0%,#cbd8e2 63%,#afbfcf 100%)}
#stage,#pane{position:relative;min-height:0;min-width:0;display:grid;place-items:center;touch-action:none}
#model{display:block;position:absolute;inset:0;width:100%;height:100%;cursor:grab;outline:none}
#model:active,#pane:active{cursor:grabbing!important}
#status{max-width:90%;position:absolute;text-align:center;line-height:1.8}
.caption{justify-content:space-between;align-self:end;padding:0 clamp(15px,2.4vw,45px);height:27px;color:#4d6376;font-size:12px}
.label{gap:7px;letter-spacing:.06em}.label svg{width:16px;height:16px}
#tris,.id{font:12px/1.2 Consolas,monospace;letter-spacing:.03em}
#reference{border-left:1px solid #b7c3cc;background:#d6dfe6}
#pane{overflow:hidden;margin:12px}
#source{max-width:100%;max-height:100%;display:block;pointer-events:none;position:absolute}
.tools{border-radius:7px;overflow:hidden;z-index:1}
.tools button{height:28px;border-radius:0;font-size:17px;padding:0 8px;min-width:31px}
#scale{font:12px Consolas,monospace}
footer{min-height:76px;border-top:1px solid var(--edge);justify-content:space-between;gap:15px;padding-bottom:env(safe-area-inset-bottom)}
.angles{display:flex;gap:3px;align-items:center}
.angles button{font-weight:550;min-width:72px}
.hint{display:flex;gap:22px;color:#627487;font-size:12px;white-space:nowrap}
.hint span{display:flex;align-items:center;gap:6px}
.hint svg{width:16px;height:16px}
.touch{display:none}
@media(max-width:850px){.hint{display:none}footer{justify-content:center;min-height:63px}header{min-height:62px}.subtitle{display:none}.caption{align-self:center}}
@media(max-width:650px){
  header{min-height:56px}h1{font-size:19px}.brand{gap:7px}.mark{width:29px}nav{gap:5px}nav button{height:34px;padding:0 9px;font-size:13px;gap:4px}#reset span{display:none}
  .angles{width:100%}.angles button{flex:1;min-width:0;padding:0;height:35px;font-size:13px}
  section{grid-template-rows:34px 1fr 4px}.caption{height:27px;font-size:11px}#tris{font-size:11px}
  #pane{margin:4px 10px}.tools button{height:25px}.id{display:none}
}
@media(max-width:730px) and (orientation:portrait){
  main{flex-direction:column}#reference{border-left:0;border-top:1px solid var(--edge);flex:.88}
}
@media(max-height:560px){header{min-height:48px}footer{min-height:49px}section{grid-template-rows:29px 1fr 3px}button{height:32px}.caption{align-self:center}#pane{margin:4px 10px}.tools button{height:23px}}
@media(max-width:435px){nav button:not(#reset) svg{display:none}nav button{padding:0 10px}}
@media(max-width:375px){header,footer{padding-inline:8px}.mark{display:none}nav button{padding:0 6px}}
@media(pointer:coarse){.mouse{display:none}.touch{display:flex}}
</style></head>
<body><header>
  <div class="brand">
    <svg class="mark" aria-hidden="true" viewBox="0 0 48 48">
      <path fill="#249b69" d="M3 33V14L12 5h24l9 9v19l-10 5H13Z"/>
      <path fill="#54cd88" d="M5 18 13 5h22l8 13Z"/>
      <path fill="#0c4f38" d="m12 5 5-4h14l5 4-5 13H17Z"/>
      <path fill="#60d696" d="M16 5h16l-3 11H19Z"/>
      <path fill="#ffbd39" d="M23 6h3v7h-3z"/>
      <path fill="#0e342d" d="M9 18h30v12l-6 11-9 5-9-5-6-11Z"/>
      <path fill="#ffc041" d="m11 21 12 3-4 3h-5Zm26 0-12 3 4 3h5Z"/>
      <path fill="#eff7f4" d="m13 29 11-3 11 3-4 10-7 4-7-4Z"/>
      <path fill="#92aaa4" d="m24 26 11 3-4 10-7 4Z"/>
      <path stroke="#436961" stroke-width="2" d="M19 32h10m-9 4h8"/>
    </svg>
    <h1>冲击波</h1><span class="subtitle">三维模型预览</span>
  </div>
  <nav aria-label="显示选项">
    <button id="weapon" data-load hidden disabled aria-pressed="true" title="显示或隐藏手持武器 (H)">${icon('<path d="m10 9 5 5-9 8-4-4zm-2-1 6-6 8 8-6 6-8-8zm4-4 8 8"/>')}武器</button>
    ${hasRef?`<button id="compare" data-load disabled aria-pressed="false" title="并排查看视频参考帧 (C)">${compare}对照</button>`:''}
    <button id="wire" data-load disabled aria-pressed="false" title="叠加网格线框 (W)">${cube}线框</button>
    <button id="reset" data-load disabled aria-label="重置视角" title="重置视角与参考图缩放 (R)">${reset}<span>重置</span></button>
  </nav>
</header>
<main>
  <section aria-label="三维模型">
    <div class="caption"><div class="label">${cube}正交视图<span class="divider">/</span><span id="angle">斜前</span></div><span id="tris"></span></div>
    <div id="stage"><canvas id="model" aria-label="拖动旋转模型，滚轮缩放，右键拖动平移"></canvas>
      <div id="status" role="status">正在载入模型…</div>
    </div>
  </section>
  ${hasRef?`<section id="reference" aria-label="视频参考帧" hidden>
    <div class="caption"><div class="label">${play}视频参考帧<span class="id"> · BV1PqVA6QEMq</span></div>
      <div class="tools"><button id="out" aria-label="缩小参考帧">−</button><button id="scale" title="还原参考帧大小">100%</button><button id="in" aria-label="放大参考帧">+</button></div>
    </div>
    <div id="pane" title="单击或滚轮放大，拖动平移"><img draggable="false" id="source" alt="冲击波正面视频参考帧" src="data:image/png;base64,${fs.readFileSync(reference).toString('base64')}"></div>
  </section>`:''}
</main>
<footer>
  <div class="angles" role="group" aria-label="预设视角">
    ${[['front','正面'],['quarter','斜前'],['side','侧面'],['back','背面'],['head','头部']].map(([id,text],i)=>
      `<button data-load disabled id="${id}" data-view="${id}" aria-pressed="false" title="${text}视角 (${i+1})">${text}</button>`).join('')}
  </div>
  <div class="hint mouse">
    <span>${icon('<path d="M5 13a7 7 0 0 0 14 0V9A7 7 0 0 0 5 9v4Zm0-4h14m-7-7v7"/><path fill="currentColor" d="M5 9a7 7 0 0 1 7-7v7z"/>')}拖动旋转</span>
    <span>${icon('<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6m-3-3v6"/>')}滚轮缩放</span>
    <span>${icon('<path d="M2 12h20M12 2v20M5 9l-3 3 3 3m14-6 3 3-3 3M9 5l3-3 3 3M9 19l3 3 3-3"/>')}右键平移</span>
  </div>
</footer>
<script type="application/octet-stream" id="binary">${binary}</script>
<script>${runtime.replace(/<\/script/gi,'<\\/script')}</script>
</body></html>`;
  const output=path.join(dir,'冲击波·模型预览.html');
  fs.writeFileSync(output,html);
  return output;
}

if(require.main===module) console.log(build());
module.exports=build;
