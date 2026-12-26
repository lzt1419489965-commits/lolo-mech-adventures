import * as T from 'three';
import {createStrikeFX} from './strike-fx.js';
import {createTrails} from './combat-trails.js';

const {cos,sin,PI,random,max,min}=Math;
const TAU=2*PI;
const rand=(a,b)=>a+(b-a)*random();
const tint=hex=>new T.Color(hex).convertLinearToSRGB();
const clamp=t=>max(0,min(t,1));

// A shared soft particle mask made from several scales of turbulent noise.
function plumeMap(){
  const n=128, data=new Uint8Array(n*n);
  const noise=Float32Array.from({length:256*256},random);
  const sample=(x,y)=>noise[(x&255)+(y&255)*256];
  const smooth=t=>t*t*(3-2*t);
  function field(x,y){
    const a=Math.floor(x),b=Math.floor(y),u=smooth(x-a),v=smooth(y-b);
    return (1-v)*((1-u)*sample(a,b)+u*sample(a+1,b))+
             v*((1-u)*sample(a,b+1)+u*sample(a+1,b+1));
  }
  for(let i=0;i<n*n;i++){
    const x=i%n/n,y=(i/n|0)/n;
    const k=.56*field(x*5,y*5)+.25*field(x*11,y*11)+
            .13*field(x*23,y*23)+.06*field(x*53,y*53);
    data[i]=255*clamp((k+.11)*1.32*(1-smooth(clamp(2*Math.hypot(x-.5,y-.5)))));
  }
  const tex=new T.DataTexture(data,n,n,T.RedFormat);
  tex.magFilter=T.LinearFilter;
  tex.minFilter=T.LinearMipmapLinearFilter;
  tex.generateMipmaps=true;
  tex.needsUpdate=true;
  return tex;
}

// Long angular faults with tapering secondary branches. This mask is baked
// once. A radial shader later reveals hot edges and leaves a cool fissure.
function fractureMap(){
  const canvas=document.createElement('canvas');
  const n=1024;
  canvas.width=canvas.height=n;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#000';ctx.fillRect(0,0,n,n);
  ctx.translate(n*.5,n*.5);
  ctx.strokeStyle='#fff';ctx.lineCap='round';
  function fault(x,y,angle,length,width,count,depth) {
    let sign=random()>.5?1:-1;
    const turn=rand(-.45,.45);
    for(let i=0;i<count;i++){
      const f=i/count;
      const dir=angle+sign*rand(.13,.94)+turn*f;
      sign*=-1;
      const step=length*rand(.69,1.65)/count;
      const dx=step*cos(dir),dy=step*sin(dir);
      ctx.lineWidth=max(1.2,width*(1-.86*f)*rand(.72,1.22));
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx,y+dy);ctx.stroke();
      x+=dx;y+=dy;
      if(depth>0 && (i===3 || i===7 || (i===9 && random()>.47))){
        fault(x,y,angle+sign*rand(.49,1.12),length*rand(.23,.43),width*.5,6,depth-1);
      }
    }
  }
  for(let j=0;j<13;j++){
    const a=(j+rand(-.22,.22))*TAU/13;
    fault(rand(4,28)*cos(a),rand(4,28)*sin(a),a,rand(258,439),rand(4.3,9.4),13,j%4===0?2:1);
  }
  const tex=new T.CanvasTexture(canvas);
  tex.anisotropy=4;
  return tex;
}

// One instanced quad batch per blend mode. Particle state lives on the CPU
// so a paused simulation or a replay always resumes at the same instant.
function billboardBatch(group,capacity,additive,texture){
  const geo=new T.InstancedBufferGeometry();
  const quad=new T.PlaneGeometry(1,1);
  geo.setIndex(quad.index);
  geo.setAttribute('position',quad.attributes.position);
  geo.setAttribute('uv',quad.attributes.uv);
  const dynamic=(key,n)=>{
    const a=new T.InstancedBufferAttribute(new Float32Array(capacity*n),n);
    a.setUsage(T.DynamicDrawUsage);geo.setAttribute(key,a);return a;
  };
  const center=dynamic('center',3),rgba=dynamic('rgba',4),params=dynamic('params',4),vel=dynamic('vel',3);
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    blending:additive ? T.AdditiveBlending:T.NormalBlending,
    uniforms:{cloud:{value:texture}},
    vertexShader: /*glsl*/`
      attribute vec3 center,vel;
      attribute vec4 rgba,params;
      varying vec4 shade;
      varying vec2 mask;
      varying float kind,above;
      void main(){
        vec4 pos=viewMatrix*vec4(center,1.);
        vec2 v=(viewMatrix*vec4(vel,0.)).xy;
        vec2 axis=vec2(cos(params.z),sin(params.z));
        kind=params.w;
        float lengthX=params.x;
        if(kind==1.){
          axis=normalize(v+vec2(.0001,.0002));
          lengthX*=max(.22,length(v)/max(.1,length(vel)));
        }
        vec2 offset=position.x*lengthX*axis+position.y*params.y*vec2(-axis.y,axis.x);
        above=center.y+dot(offset,viewMatrix[1].xy);
        pos.xy+=offset;
        gl_Position=projectionMatrix*pos;
        mask=uv;
        shade=rgba;
      }
    `,
    fragmentShader: /*glsl*/`
      varying vec4 shade;
      varying vec2 mask;
      varying float kind,above;
      uniform sampler2D cloud;
      void main(){
        vec2 d=mask*2.-1.;
        float r=dot(d,d);
        vec4 c=shade;
        if(kind==0.){
          c.a*=texture2D(cloud,mask).r;
        }else if(kind==1.||kind==4.){
          float a=max(0.,1.-r);
          c.a*=a*(.63+.96*mask.x);
          c.rgb+=.45*pow(a,5.);
        }else if(kind==2.){
          c.a*=exp(-6.*r)*max(0.,1.-r);
          c.rgb+=.44*exp(-20.*r);
        }else {
          float fire=texture2D(cloud,mask).r;
          c.rgb+=pow(fire,3.)*.96;
          c.a*=fire;
        }
        if(kind!=1.)c.a*=smoothstep(.0,.42,above);
        gl_FragColor=c;
      }
    `
  });
  const mesh=new T.Mesh(geo,mat);
  mesh.frustumCulled=false;
  mesh.renderOrder=additive?9:6;
  mesh.visible=false;
  group.add(mesh);
  const live=[];
  function add(kind,pos,hex,w,h,duration,vx,vy,vz,alpha=1,gravity=0,grow=0){
    const p=live.length<capacity ? {}:live.shift();
    Object.assign(p,{kind,x:pos.x,y:pos.y,z:pos.z,t:0,w,h,duration,vx,vy,vz,alpha,gravity,grow,
      angle:rand(0,TAU),spin:rand(-1.9,1.9),color:tint(hex)});
    live.push(p);
    return p;
  }
  function update(dt){
    let n=0;
    for(const p of live){
      p.t+=dt;
      const t=p.t/p.duration;
      if(t>=1)continue;
      const age=p.t,fy=p.y+p.vy*age-p.gravity*age*age*.5;
      if(fy<-.03 && p.gravity>0)continue;
      const size=1+t*p.grow,spin=p.angle+p.spin*age;
      let alpha=p.alpha*(1-t)*(p.kind===2?1-t:1);
      if(p.kind===0)alpha*=.7+.3*min(1,t*5);
      center.setXYZ(n,p.x+p.vx*age,fy,p.z+p.vz*age);
      vel.setXYZ(n,p.vx,p.vy-p.gravity*age,p.vz);
      rgba.setXYZW(n,p.color.r,p.color.g,p.color.b,alpha);
      params.setXYZW(n,p.w*size,p.h*size,spin,p.kind);
      live[n++]=p;
    }
    live.length=n;
    geo.instanceCount=n;
    mesh.visible=n>0;
    if(n)center.needsUpdate=rgba.needsUpdate=params.needsUpdate=vel.needsUpdate=true;
  }
  return {add,update,clear(){live.length=0;mesh.visible=false}};
}

function rubble(group){
  const count=148;
  const mesh=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),
    new T.MeshLambertMaterial({flatShading:true}),count);
  mesh.visible=false;
  mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  group.add(mesh);
  const parts=[],matrix=new T.Matrix4(),rotation=new T.Euler(),stretch=new T.Vector3();
  function add(pos,amount,scale,metal=false){
    for(let j=0;j<amount;j++){
      if(parts.length===count)parts.shift();
      const a=rand(0,TAU),speed=rand(2,13)*scale;
      parts.push({
        x:pos.x,y:pos.y+.16,z:pos.z,vx:cos(a)*speed,vy:rand(2.9,10)*scale,vz:sin(a)*speed,
        size:rand(.032,metal?.21:.116)*scale,phase:a,spin:rand(-9,12),age:0,
        color:new T.Color(metal?(j%3?0x37384c:0x878e9d):(j%3?0x572c20:0x8b4732))
      });
    }
  }
  function update(dt){
    let n=0;
    for(const p of parts){
      const t=p.age+=dt,y=p.y+p.vy*t-11.4*t*t;
      if(y<0 || t>1.8)continue;
      const a=p.phase+t*p.spin;
      rotation.set(a,a*2,a*.83);
      matrix.makeRotationFromEuler(rotation).scale(stretch.set(p.size,p.size*.72,p.size*1.56));
      matrix.setPosition(p.x+t*p.vx,y,p.z+t*p.vz);
      mesh.setMatrixAt(n,matrix);
      mesh.setColorAt(n,p.color);
      parts[n++]=p;
    }
    mesh.visible=n>0;
    mesh.count=parts.length=n;
    if(n)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
  }
  return {add,update,clear(){parts.length=0;mesh.visible=false}};
}

function quakeMaterial(faults) {
  return new T.ShaderMaterial({
    depthWrite:false,transparent:true,
    uniforms:{faults:{value:faults},hue:{value:new T.Color()},age:{value:0}},
    vertexShader: /*glsl*/`
      varying vec2 q;
      void main(){
        q=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: /*glsl*/`
      varying vec2 q;
      uniform float age;
      uniform vec3 hue;
      uniform sampler2D faults;
      void main(){
        float r=length(2.*q-1.);
        float edge=1.-smoothstep(.87,1.,r);
        vec2 p=q+.00071*sin(q.yx*281.+q*81.)+.00026*sin(q*745.+q.yx*478.);
        float line=texture2D(faults,p).r;
        float glow=texture2D(faults,p,1.45).r;
        float halo=texture2D(faults,p,3.8).r;
        float spread=.06+age*4.75;
        float wave=.019+age*2.84;
        float radius=r-wave;
        float ring=(exp(-1800.*radius*radius)+.57*exp(-359.*radius*radius))*(1.-smoothstep(.16,.43,age));
        float light=exp(-r*r*14.)*(1.-smoothstep(.06,.49,age));
        float reveal=1.-smoothstep(spread-.12,spread+.06,r);
        float blaze=1.-smoothstep(.1,1.52,age);
        float core=(line+glow*.52+halo*.84)*reveal;
        float heat=blaze*(.52+1.05*exp(-age*3.65));
        float shadow=(1.-smoothstep(2.45,5.,age))*.55*line*reveal;
        float opacity=max(shadow,(ring*.79+light*.91+core*heat))*edge;
        vec3 hot=mix(hue,vec3(1.,.84,.58),.37);
        vec3 cooled=mix(vec3(.076,.023,.014),hot,clamp(heat*1.62,0.,1.));
        vec3 col=cooled+.34*heat*line+.16*ring+.24*light;
        gl_FragColor=vec4(col,min(opacity,1.));
      }
    `
  });
}

function slashMaterial(){
  return new T.ShaderMaterial({
    side:T.DoubleSide,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    uniforms:{hue:{value:new T.Color()},age:{value:0},side:{value:1}},
    vertexShader: /*glsl*/`
      varying vec2 band;
      uniform float age,side;
      void main(){
        float head=min(1.,age*1.56+.09);
        float tail=pow(age,2.7);
        float t=mix(tail,head,uv.x);
        float a=side*(1.43-2.86*t);
        float r=.89+.217*(uv.y-.5)*sin(uv.x*3.14159)+.072*sin(t*3.14159);
        vec3 p=vec3(sin(a)*r,.15*cos(t*3.14159)+.046*uv.y,-cos(a)*r);
        band=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader: /*glsl*/`
      varying vec2 band;
      uniform vec3 hue;
      uniform float age;
      void main(){
        float h=band.y-.7;
        float fade=(1.-smoothstep(.42,1.,age))*sin(band.x*3.14159);
        float razor=exp(-620.*h*h);
        float edge=exp(-42.*h*h);
        float wake=exp(-340.*pow(abs(band.y-.34),2.));
        gl_FragColor=vec4(hue+.67*razor,(edge*.76+razor+.32*wake+.22*band.y)*fade);
      }
    `
  });
}

export function createFX(scene) {
  const group=new T.Group();
  scene.add(group);
  const tex=plumeMap(),cracks=fractureMap();
  const mist=billboardBatch(group,256,false,tex);
  const glints=billboardBatch(group,576,true,tex);
  const chips=rubble(group);
  const floor=new T.PlaneGeometry(2,2).rotateX(-PI/2),sweep=new T.PlaneGeometry(1,1,80,1);
  const waves=[],arcs=[];
  const crystal=new T.InstancedMesh(new T.OctahedronGeometry(1,0),
   new T.MeshStandardMaterial({color:0x8eebff,roughness:.21,metalness:.53,emissive:0x176198,
    transparent:true,opacity:.83,flatShading:true,depthWrite:false}),82);
  const iceNode=new T.Object3D(),pattern=[];
  crystal.frustumCulled=false;crystal.visible=false;group.add(crystal);
  let iceAge=0;
  function freeze(pos,yaw,radius){
   iceAge=0;pattern.length=0;crystal.visible=true;
   for(let i=0;i<82;i++){
    const a=yaw+(i%2?1:-1)*rand(.02,2.87),r=radius*rand(.28,.96);
    const h=rand(.43,2.43)*(1-.23*Math.cos(a-yaw));
    const x=pos.x-r*sin(a),z=pos.z-r*cos(a);
    pattern.push({x,z,a,r,h,w:rand(.103,.417)});
    if(i%2===0){
     point.set(x,.29,z);
     mist.add(0,point,0x7ce4ff,2.2,1.2,.65,-sin(a)*2,1.67,-cos(a)*2,.68,0,1.35);
     glints.add(1,point,0xbff9ff,.68,.062,rand(.24,.78),-sin(a)*7,rand(2,12),-cos(a)*7,1.3,16,.06)
    }
   }
   flash(pos,0x53beff,34);
  }
  function iceStep(dt){
   iceAge+=dt;
   if(iceAge>1.1){crystal.visible=false;return}
   for(let i=0;i<pattern.length;i++){
    const {x,z,a,r,h,w}=pattern[i],t=Math.max(0,iceAge-r*.015);
    const size=Math.max(.001,Math.min(1,t*7.5)*(1-Math.pow(Math.min(t/.9,1),3)));
    iceNode.position.set(x,h*(size-.652),z);
    iceNode.rotation.set(-.39-.14*cos(i),a,.17*sin(i),'YXZ');
    iceNode.scale.set(w*size,h*size,w*1.23*size);
    iceNode.updateMatrix();crystal.setMatrixAt(i,iceNode.matrix)
   }
   crystal.instanceMatrix.needsUpdate=true
  }
  const light=new T.PointLight(0xffa452,0,11,1.6);
  group.add(light);
  let lightPower=0;
  function flash(pos,hex,power){
    if(power<lightPower)return;
    light.position.copy(pos); light.position.y+=.72;
    light.color.set(hex);
    lightPower=light.intensity=power;
  }
  function borrow(pool,geo,make,limit,hex){
    let m=pool.find(m=>!m.visible);
    if(!m){
      if(pool.length>=limit)m=pool.reduce((a,b)=>a.userData.age>b.userData.age?a:b);
      else{
        m=new T.Mesh(geo,make());
        m.frustumCulled=false;group.add(m);pool.push(m);
      }
    }
    m.visible=true;
    m.userData.age=0;
    m.material.uniforms.hue.value.copy(tint(hex));
    m.material.uniforms.age.value=0;
    return m;
  }
  const point=new T.Vector3();
  function dust(pos,scale=1){
    for(let i=0;i<4;i++){
      const a=rand(0,TAU),r=scale*rand(.1,.58),s=scale*rand(.84,1.64);
      point.set(pos.x+r*cos(a),.12*scale,pos.z+r*sin(a));
      mist.add(0,point,i%2?0xd1925f:0xc37f4f,s*1.22,s,rand(.48,.91),
        cos(a)*r*2+.45,rand(.46,1.33)*scale,sin(a)*r*2,.46,0,1.32);
    }
  }
  function sparks(pos,color=0xffb060,count=10){
    for(let i=0;i<count;i++){
      const a=rand(0,TAU),s=rand(4,17),k=rand(.045,.128);
      glints.add(1,pos,i%4?color:0xfff4cd,rand(.35,1.33),k,rand(.19,.47),
        cos(a)*s,rand(-2,10),sin(a)*s,1.45,18,-.57);
    }
    glints.add(2,pos,color,1.59,1.59,.114,0,0,0,.81,0,.31);
    flash(pos,color,3.7);
  }
  function blast(pos,color=0xff862a,scale=1){
    const small=scale<.6;
    sparks(pos,color,small?10:26);
    chips.add(pos,small?6:13,scale,true);
    glints.add(2,pos,color,5.4*scale,5.4*scale,.21,0,.8,0,.94,0,.51);
    for(let i=0;i<(small?6:12);i++){
      const a=rand(0,TAU),r=rand(.4,4.8)*scale,w=rand(1.11,3.4)*scale;
      const vx=r*cos(a),vz=r*sin(a);
      glints.add(3,pos,i%3?color:0xff4114,w,w,rand(.36,.67),vx,rand(.81,5.61),vz,.99,0,.98);
      mist.add(0,pos,i%2?0x624131:0x332832,w,w,rand(.7,1.55),vx*.79+.4,rand(.9,3.6),vz*.79,.71,0,1.65);
    }
    flash(pos,color,23*scale);
  }
  function slash(pos,yaw,color=0x6edfff,radius=4,side=1,bank=0,pitch=0){
    const m=borrow(arcs,sweep,slashMaterial,12,color);
    m.renderOrder=8;
    m.material.uniforms.side.value=side;
    m.position.copy(pos);
    m.rotation.set(pitch,yaw,bank,'YXZ');
    m.scale.setScalar(radius);
  }
  function quake(pos,color=0xffb43e,radius=14){
    const m=borrow(waves,floor,()=>quakeMaterial(cracks),4,color);
    m.renderOrder=-7;
    m.position.set(pos.x,.031,pos.z);
    m.rotation.y=rand(0,TAU);
    m.scale.setScalar(radius);
    const s=radius/14;
    point.set(pos.x,.19,pos.z);
    chips.add(point,58,s);
    glints.add(2,point,color,6*s,3*s,.29,0,.7,0,.73,0,.84);
    flash(point,color,23*s);
    for(let i=0;i<107;i++){
      const a=rand(0,TAU),speed=rand(9,35)*s,k=rand(.025,.106);
      glints.add(1,point,i%3?color:0xfff4d9,rand(.22,1.69)*s,k,rand(.22,.61),
        speed*cos(a),rand(.5,8.76)*s,speed*sin(a),1.43,16,-.71);
    }
    for(let j=0;j<29;j++) {
      const a=rand(0,TAU),r=rand(1.9,9.4)*s;
      const size=rand(1.14,3.52)*s;
      mist.add(0,point,j%3?0xe5b474:0xaa6840,size*1.1,size,rand(.45,1.1),
        r*cos(a),rand(.4,3.07)*s,r*sin(a),.68,0,1.23);
    }
  }
  const strike=createStrikeFX(group,glints,mist,flash,borrow);
  const trails=createTrails(group,glints,mist);
  function update(dt){
    strike.update(dt);
    if(crystal.visible)iceStep(dt);
    lightPower*=Math.exp(-dt*13);
    light.intensity=lightPower<.01?0:lightPower;
    for(const m of waves)if(m.visible){
      const t=m.userData.age+=dt;
      m.material.uniforms.age.value=t;m.visible=t<5;
    }
    for(const m of arcs)if(m.visible){
      const t=(m.userData.age+=dt)/.22;
      m.material.uniforms.age.value=t;m.visible=t<1;
    }
    mist.update(dt);glints.update(dt);chips.update(dt);
  }
  function clear(){
    for(const m of waves)m.visible=false;
    for(const m of arcs)m.visible=false;
    crystal.visible=false;light.intensity=lightPower=0;
    mist.clear();glints.clear();chips.clear();strike.clear();trails.clear();
  }
  return {update,clear,dust,sparks,blast,slash,quake,freeze,strike,trails};
}
