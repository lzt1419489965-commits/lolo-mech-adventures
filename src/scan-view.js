import * as T from 'three';

// The hangar has its own camera and scene. Only the selected model moves
// between scenes. Its skin, pose controller and battle materials stay intact.
const poseSize = [
  // centre height, height & span in model units, then the vehicle equivalents
  [3.18, 6.48, 5.65, .91, 3.95, 6.15],
  [2.28, 4.76, 6.02, 1.35, 4.42, 6.45],
  [2.28, 4.8, 7.64, 1.4, 4.68, 7.12],
  [2.25, 4.94, 4.85],
  [2.3, 4.88, 6.13, 1.36, 4.7, 6.92],
  [2.3, 4.82, 6.02, 1.34, 3.95, 5.74],
  [2.29, 4.86, 5.52]
];

// Render normals, height lines and distance to a small offscreen buffer.
// Computing outlines in screen space avoids showing every internal triangle
// of the high-poly models and keeps the line width stable when zooming.
const scanVertex = /*glsl*/`
  varying vec3 surface, orientedNormal;
  varying float eyeDepth, enamel;
  void main(){
    enamel=sqrt(max(dot(color,vec3(.32,.53,.15)),0.));
    vec4 position4=vec4(position,1.);
    vec3 n=normal;
    #ifdef USE_INSTANCING
      position4=instanceMatrix*position4;
      n=mat3(instanceMatrix)*n;
    #endif
    vec4 view=modelViewMatrix*position4;
    orientedNormal=normalMatrix*n;
    surface=(modelMatrix*position4).xyz;
    eyeDepth=-view.z;
    gl_Position=projectionMatrix*view;
  }
`;
const scanFragment = /*glsl*/`
  varying vec3 surface, orientedNormal;
  varying float eyeDepth, enamel;
  uniform float centre, clock, yaw, grid;
  void main(){
    vec3 n=normalize(orientedNormal);
    vec3 p=surface*grid;
    p.xz=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*p.xz;
    vec3 w=max(fwidth(p),vec3(.00001));
    vec3 lattice=(1.-smoothstep(.0,.94,abs(fract(p+.5)-.5)/w))
          *smoothstep(.003,.038,w)*(1.-smoothstep(.25,.5,w));
    float line=max(lattice.y,max(lattice.x,lattice.z));
    float plane=fract(.21*clock);
    float flash=exp(-62.*abs(surface.y*.154+.03-plane));
    float rim=pow(1.-clamp(n.z,.0,1.),2.);
    float intensity=.084+.11*enamel+.103*max(0.,dot(n,normalize(vec3(-.4,.73,.58))))
      +.34*line+.39*rim+.26*flash;
    gl_FragColor=vec4(.5+.5*n.xy,.5+(eyeDepth-centre)*.087,min(.995,intensity));
  }
`;
const outlineFragment = /*glsl*/`
  varying vec2 coord;
  uniform sampler2D scan;
  uniform vec2 delta;
  float edge(vec4 here, vec4 other){
    vec3 change=abs(here.rgb-other.rgb);
    return max(max(change.x,change.y)*1.65,change.z*9.);
  }
  void main(){
    vec4 c=texture2D(scan,coord);
    vec4 l=texture2D(scan,coord-vec2(delta.x,0.));
    vec4 r=texture2D(scan,coord+vec2(delta.x,0.));
    vec4 d=texture2D(scan,coord-vec2(0.,delta.y));
    vec4 u=texture2D(scan,coord+vec2(0.,delta.y));
    float inside=smoothstep(.0,.065,c.a);
    float border=max(max(edge(c,l),edge(c,r)),max(edge(c,d),edge(c,u)));
    float line=smoothstep(.11,.68,border);
    float shade=clamp(c.a+.59*line,0.,1.);
    vec3 hue=mix(vec3(.01,.16,.075),vec3(.45,1.,.102),smoothstep(.055,.72,shade));
    hue+=vec3(.43,.12,.21)*smoothstep(.69,.998,shade);
    float a=max(inside*(.56+.44*smoothstep(.073,.59,shade)),line*.75);
    gl_FragColor=vec4(hue*a,a);
  }
`;

// A curved perspective grid. Paint only when the layout changes so rotation
// does not require another full-screen WebGL pass.
function drawTunnel(canvas, width, height, x, y) {
  const ratio=Math.min(window.devicePixelRatio,1.6,2280/width);
  canvas.width=Math.round(width*ratio);
  canvas.height=Math.round(height*ratio);
  const c=canvas.getContext('2d');
  const s=Math.max(width/1550,height/960);
  c.scale(ratio,ratio);
  const haze=(cx,cy,rx,ry,color)=>{
    c.save();
    c.translate(cx,cy);c.scale(rx,ry);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);g.addColorStop(1,'transparent');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  };
  c.fillStyle='#010617';c.fillRect(0,0,width,height);
  c.globalCompositeOperation='lighter';
  haze(x,y,760*s,525*s,'#082e63');
  haze(width*.10,height*.6,400*s,318*s,'#002267');
  haze(width*.82,height*.16,390*s,286*s,'#05174c');
  haze(x,y,170*s,120*s,'#276bb6');
  const path=new Path2D();
  const point=(u,v)=>{
    const r=22*Math.exp(v*4.05);
    const a=u+1.76*v-.87*v*v;
    const ox=138*Math.sin((v-.18)*4.35)-35*v;
    const oy=-111*Math.sin(5.78*v+.09)+50*v;
    return [x+(ox+r*1.28*Math.cos(a))*s,y+(oy+r*.93*Math.sin(a))*s];
  };
  for(let i=0;i<32;i++){
    const angle=i*Math.PI/16;
    path.moveTo(...point(angle,0));
    for(let j=1;j<=108;j++)path.lineTo(...point(angle,j/108));
  }
  for(let j=0;j<=22;j++){
    const v=j/22;
    path.moveTo(...point(0,v));
    for(let i=1;i<=112;i++)path.lineTo(...point(i*Math.PI/56,v));
  }
  for(const [size,color] of [[18,'#0b2d631b'],[7,'#144f8830'],[3,'#3165bb35'],[1,'#64a6e750']]){
    c.lineWidth=s*size;c.strokeStyle=color;c.stroke(path);
  }
  let seed=91;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  for(let i=0;i<380;i++){
    const px=random()*width,py=random()*height,size=(.4+Math.pow(random(),5)*1.6)*s;
    c.fillStyle='rgba(129,199,255,'+(.12+.6*random())+')';
    c.fillRect(px,py,size,size);
  }
  c.globalCompositeOperation='source-over';
  const shade=c.createLinearGradient(0,0,0,height);
  for(const [offset,color] of [[0,'#010718fa'],[.16,'#01081855'],[.45,'#00091b16'],[.76,'#0007206b'],[1,'#010615fc']])shade.addColorStop(offset,color);
  c.fillStyle=shade;c.fillRect(0,0,width,height);
}

export function createScanner(renderer,environment){
  const room=new T.Scene(), camera=new T.PerspectiveCamera(23,1,.2,140);
  room.environment=environment;room.environmentIntensity=.86;
  room.add(new T.HemisphereLight(0xeaf6ff,0x939dbc,1.38));
  for(const [x,y,z,color,intensity] of [[-4,6,5,0xfff7e8,3.02],[4,1,4,0xcce8ff,1.78],[2,4,-4,0x8dc4ff,3.9]]){
    const light=new T.DirectionalLight(color,intensity);
    light.position.set(x,y,z);room.add(light);
  }
  const target=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearFilter,magFilter:T.LinearFilter});
  const normalPass=new T.ShaderMaterial({
    uniforms:{centre:{value:1},clock:{value:0},yaw:{value:0},grid:{value:1}},
    vertexColors:true,vertexShader:scanVertex,fragmentShader:scanFragment
  });
  const screen=new T.Scene(), flat=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const delta=new T.Vector2();
  const outline=new T.ShaderMaterial({
    depthWrite:false,depthTest:false,
    uniforms:{scan:{value:target.texture},delta:{value:delta}},
    vertexShader:`varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:outlineFragment
  });
  screen.add(new T.Mesh(new T.PlaneGeometry(2,2),outline));
  const area=document.getElementById('modelZone'), tunnel=document.getElementById('tunnel');
  let region, lastModel;
  function resize(){
    region=null;
  }
  function layout(){
    const b=area.getBoundingClientRect();
    if(!b.width||!b.height)return false;
    const w=Math.round(b.width),h=Math.round(b.height);
    region={x:Math.round(b.left),y:Math.round(innerHeight-b.bottom),w,h};
    const pixel=renderer.getPixelRatio();
    // A larger normal buffer avoids the jagged one-pixel steps on small
    // shoulder parts. Scale back automatically on very large canvases.
    const res=Math.max(pixel,Math.min(1.55,1152/w));
    const sw=Math.max(1,Math.round(w*res)),sh=Math.max(1,Math.round(h*res));
    target.setSize(sw,sh);
    const stroke=Math.max(.74,h/535);
    delta.set(stroke/w,stroke/h);
    drawTunnel(tunnel,innerWidth,innerHeight,b.left+b.width*.70,b.top+b.height*.56);
    return true;
  }
  function draw({model,id,zoom,clock,morph,lift,scanning}){
    if(!region&&!layout())return;
    const {x,y,w,h}=region;
    if(model.root.parent!==room){
      if(lastModel)room.remove(lastModel);
      lastModel=model.root;
      room.add(lastModel);
    }
    const [cy,hh,ww,vy=cy,vh=hh,vw=ww]=poseSize[Math.min(id,6)];
    const mix=(a,b)=>T.MathUtils.lerp(a,b,morph);
    const focus=lastModel.position.y+mix(cy,vy)-lift*.62;
    const size=Math.max(mix(hh,vh)*1.075,mix(ww,vw)*h/w*1.095);
    const distance=(size+lift*.9)*zoom/(2*Math.tan(camera.fov*Math.PI/360));
    const pitch=mix(.092,id===1?.58:.31);
    camera.aspect=w/h;camera.updateProjectionMatrix();
    camera.position.set(0,focus+Math.sin(pitch)*distance,Math.cos(pitch)*distance);
    camera.lookAt(0,focus,0);
    renderer.setViewport(x,y,w,h);
    if(scanning){
      const u=normalPass.uniforms;
      u.centre.value=distance;u.clock.value=clock;u.yaw.value=lastModel.rotation.y;u.grid.value=15/hh;
      room.overrideMaterial=normalPass;
      renderer.setRenderTarget(target);
      renderer.render(room,camera);
      renderer.setRenderTarget(null);
      room.overrideMaterial=null;
      renderer.render(screen,flat);
    }else renderer.render(room,camera);
    renderer.setViewport(0,0,innerWidth,innerHeight);
  }
  return {draw,resize};
}
