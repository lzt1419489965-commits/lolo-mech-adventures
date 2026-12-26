import * as T from 'three';
import {createRelays} from './arena-landmarks.js';

// The floor is flat for combat. Two wind scales and a fine granular layer
// give it depth without changing the foot contact point.
const tau = Math.PI * 2;
const clamp = t => Math.max(0, Math.min(1, t));
function smooth(a,b,t) {
  const k = clamp((t-a)/(b-a));
  return k*k*(3-2*k);
}
function randomSequence(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
const random = randomSequence(9114);
const noiseTable = Float32Array.from({length:65536},random);
function noise(x,y,mask=255) {
  const i = Math.floor(x), j = Math.floor(y);
  const u = x-i, v = y-j;
  const a = u*u*(3-2*u), b = v*v*(3-2*v);
  const c = i&mask, d = (i+1)&mask;
  const e = (j&mask)*256, f = ((j+1)&mask)*256;
  return (1-b)*((1-a)*noiseTable[c+e]+a*noiseTable[d+e])+
             b *((1-a)*noiseTable[c+f]+a*noiseTable[d+f]);
}
function makeSandTexture() {
  const n = 512, data = new Uint8Array(n*n*4), rand = randomSequence(940);
  for (let i=0;i<n*n;i++) {
    const x = (i%n)/n, z = Math.floor(i/n)/n;
    data[i*4]   = 255*(noise(x*8,z*8,7)*.75 + noise(x*16,z*16,15)*.25);
    data[i*4+1] = 255*(noise(z*8+2,x*8+4,7)*.65 + noise(x*32,z*32,31)*.35);
    data[i*4+2] = 255*rand();
    data[i*4+3] = 130;
  }
  // Pits and pebbles, each with a lit lip and a lee shadow.
  for(let k=0;k<4900;k++) {
    const x=rand()*n,z=rand()*n,r=.45+2.2*Math.pow(rand(),4),v=rand()>.8 ? 1 : -1;
    for(let i=Math.floor(x-r*1.5);i<=x+r*1.5;i++)for(let j=Math.floor(z-r*1.5);j<=z+r*1.5;j++) {
      const a=(i-x)/r,b=(j-z)/r;
      const w=clamp(1.45-Math.sqrt(a*a+b*b));
      const p=4*((i&511)+n*(j&511))+3;
      data[p]=Math.min(255,Math.max(0,data[p]+w*(v*(.48*a-b)*180-53)));
    }
  }
  const tex = new T.DataTexture(data,n,n);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipMapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.anisotropy=4;
  tex.needsUpdate = true;
  return tex;
}

const fogGLSL = /*glsl*/`
uniform vec3 sunVec;
uniform vec3 terrainTint;
uniform float frost,arena;
varying vec3 wp;
vec3 atmosphere(vec3 base) {
  vec3 ray = wp-cameraPosition;
  float d = length(ray);
  float glow = pow(max(0.,dot(ray/d,sunVec)),8.);
  float ground = exp(-max(wp.y,0.)*.064);
  float haze = max(0.,d-26.)*(.00064 + ground*.00205);
  vec3 tint = mix(vec3(.254,.161,.125),vec3(.334,.141,.057),ground);
  tint += glow*vec3(.174,.126,.066);
  vec3 snow=vec3(.68,.86,1.)*(.14+base.r*1.78);
  vec3 surface=mix(base,snow,frost);
  tint=mix(tint,vec3(.45,.6,.78),frost);
  if(arena>.5){
    float depth=max(0.,d-22.);
    haze=depth*(.0029+.0016*ground);
    tint=mix(vec3(.315,.427,.563),vec3(.648,.543,.445),ground);
    tint+=glow*vec3(.141,.118,.093);
  }
  return mix(surface,tint,1.-exp(-haze))*terrainTint;
}
`;
const dunesGLSL = /*glsl*/`
      vec3 sandSurface(){
        vec2 p=wp.xz;
        vec3 ray=wp-cameraPosition;
        vec2 wind=texture2D(sand,p*.009).rg;
        vec2 warp=texture2D(sand,p*.023).rg;
        vec2 fine=texture2D(sand,p*.145).rg;
        vec4 detail=texture2D(sand,p*.209);
        vec4 fleck=texture2D(sand,p*.514);
        float phase = dot(p,vec2(2.62,4.18)) + 16.*wind.x+4.1*warp.y+.36*fine.x;
        float b = sin(phase);
        float ridges=sin(phase-.48*cos(phase))*.118 + .053*b;
        float vis = 1.-smoothstep(.7,3.,fwidth(phase));
        ridges *= vis * (.25+1.06*wind.y);
        float strata = wind.x*.67+warp.x*.26+.07*fine.y;
        float micro = (detail.b-.5)*.17+(fleck.b-.5)*.23+(detail.a-.5)*.96+(fleck.a-.5)*.6;
        vec3 sandColor=mix(vec3(.080,.017,.011),vec3(.296,.079,.023),strata);
        float sheen=pow(max(0.,dot(normalize(ray),sunVec)),5.);
        sandColor *= (1.+(fine.x-.5)*.068+(detail.r-.5)*.07+micro+ridges);
        sandColor += sheen*vec3(.076,.051,.031)*(1.+ridges*2.2+micro);
        if(arena>.5){
          float stain=smoothstep(.29,.65,wind.g*.52+warp.g*.44+fine.y*.04);
          vec3 bed=mix(vec3(.258,.112,.068),vec3(.551,.345,.194),strata);
          bed=mix(bed,vec3(.234,.159,.129),stain*.44);
          float mineral=1.-smoothstep(.018,.102,abs(warp.x-.356+.083*fine.y));
          float sediment=clamp(.79+.65*(stain-.3)+.66*(fine.x-.48),.56,1.38);
          bed*=1.+ridges*(.25+stain*.62)+micro*sediment+.23*(fine.x-.5)-mineral*.094;
          sandColor=bed+sheen*vec3(.088,.073,.056)*(1.+micro);
        }
        return sandColor;
      }
`;

function ground(scene, tex, sunVec, shadowTex, terrainTint, frost,arena) {
  const uniforms = T.UniformsUtils.clone(T.UniformsLib.lights);
  uniforms.sand = {value:tex};
  uniforms.sunVec = {value:sunVec};
  uniforms.terrainTint = {value:terrainTint};
  uniforms.frost = frost;
  uniforms.arena = arena;
  uniforms.rockAO = {value:shadowTex};
  const mat = new T.ShaderMaterial({
    lights:true, uniforms,
    vertexShader: /*glsl*/`
      #include <common>
      #include <shadowmap_pars_vertex>
      varying vec3 wp;
      void main() {
        vec4 worldPosition=modelMatrix*vec4(position,1.);
        wp=worldPosition.xyz;
        vec3 transformedNormal=normalMatrix*normal;
        gl_Position=projectionMatrix*viewMatrix*worldPosition;
        #include <shadowmap_vertex>
      }
    `,
    fragmentShader: /*glsl*/`
      #include <common>
      #include <packing>
      #include <lights_pars_begin>
      #include <shadowmap_pars_fragment>
      #include <shadowmask_pars_fragment>
      uniform sampler2D sand,rockAO;
      ${fogGLSL}
      ${dunesGLSL}
      void main(){
        vec3 sandColor=sandSurface();
        float occlusion = texture2D(rockAO,wp.xz/400.+.5).r;
        float shadow = getShadowMask() * occlusion;
        sandColor *= mix(mix(vec3(.273,.238,.37),vec3(.256,.376,.67),arena),vec3(1.),shadow);
        gl_FragColor=vec4(atmosphere(sandColor),1.);
        #include <colorspace_fragment>
      }
    `
  });
  const geo = new T.CircleGeometry(209,144).rotateX(-Math.PI/2);
  const mesh = new T.Mesh(geo,mat);
  mesh.receiveShadow=true;
  scene.add(mesh);
  return mesh;
}

function sky(scene,tex,sunVec,lighting) {
  const mat = new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false,
    uniforms:{sunVec:{value:sunVec},sand:{value:tex},...lighting},
    vertexShader: /*glsl*/`
      varying vec3 dir;
      void main(){
        dir=position;
        vec4 pos=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);
        gl_Position=pos.xyww;
      }
    `,
    fragmentShader: /*glsl*/`
      uniform vec3 sunVec;
      uniform vec3 horizon,zenith,disc;
      uniform float night,arena;
      uniform sampler2D sand;
      varying vec3 dir;
      void main(){
        vec3 rd=normalize(dir);
        float h=max(rd.y,0.);
        float r=length(rd-sunVec);
        vec3 c = mix(horizon,zenith,1.-exp(-h*3.12));
        c += disc*(.78*exp(-r*r*4.9)+.44*exp(-r*14.));
        c += mix(vec3(1.,.97,.91),vec3(.63,.81,1.),night)*(1.-smoothstep(.021,.024,r));
        vec2 p=rd.xz/(.1+h);
        vec2 cirrus=texture2D(sand,p*vec2(.054,.19)).rg;
        float cloud=smoothstep(.58,.94,cirrus.x*.7+.3*cirrus.y);
        c+=cloud*vec3(.059,.048,.041)*smoothstep(.1,.52,h)*(1.-night*.76);
        if(arena>.5){
          vec2 wind=p*vec2(.115,.327)+vec2(.14,-.1);
          float noise=texture2D(sand,wind).x*.59+texture2D(sand,wind*2.75).g*.28+texture2D(sand,wind*6.5).x*.13;
          float bank=smoothstep(.43,.671,noise)*smoothstep(.014,.18,h);
          c=mix(c,vec3(.935,.913,.891),bank*.54);
          c+=vec3(.17,.19,.21)*exp(-abs(r-.052)*140.);
        }
        if(night>.0) {
          vec2 st=rd.xz/max(.01,rd.y+.38)*220.;
          float speck=step(.994,fract(sin(dot(floor(st),vec2(97.1,41.7)))*17384.22));
          c+=speck*night*smoothstep(.03,.36,h)*(1.-smoothstep(.03,.28,length(fract(st)-.5)));
        }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }
    `
  });
  const dome=new T.Mesh(new T.SphereGeometry(320,32,22),mat);
  dome.frustumCulled=false;
  dome.renderOrder=5;
  scene.add(dome);
}

// Radiance map for metal panels. The small intense sun and broad sky band
// generate specular edges on the vehicles, including during transformation.
function environment(sunVec) {
  const w=512,h=256, pixels=new Uint16Array(w*h*4);
  const half=T.DataUtils.toHalfFloat;
  for(let j=0;j<h;j++) {
    const phi=Math.PI*((j+.5)/h-.5),y=Math.sin(phi);
    for(let i=0;i<w;i++){
      const a=tau*((i+.5)/w-.5);
      const x=Math.cos(a)*Math.cos(phi),z=Math.sin(a)*Math.cos(phi);
      const d=Math.max(0,x*sunVec.x+y*sunVec.y+z*sunVec.z);
      const lit=42*Math.pow(d,465)+.69*Math.pow(d,6);
      const ridge=.106+.18*noise(x*6,z*6)+.08*noise(x*25,z*25);
      const [r,g,b]=y<0 ? [.115,.059,.046] :
        y<ridge ? [.053,.029,.025] :
        [1.34-1.12*y,1.13-.79*y,.86-.26*y];
      const k=(j*w+i)*4;
      pixels[k]=half(r+lit);pixels[k+1]=half(g+lit*.81);pixels[k+2]=half(b+lit*.6);
      pixels[k+3]=half(1);
    }
  }
  const t=new T.DataTexture(pixels,w,h,T.RGBAFormat,T.HalfFloatType);
  t.mapping = T.EquirectangularReflectionMapping;
  t.minFilter=t.magFilter=T.LinearFilter;
  t.needsUpdate=true;
  return t;
}

function mountains(scene,tex,sunVec,terrainTint,frost,arena) {
  // A continuous ring of ridged, domain-warped relief. Low passes and a
  // notch beneath the sun preserve the bright gap at the eastern horizon.
  const around=1024, across=105, wedge=64;
  const positions=new Float32Array(around*across*3);
  for(let j=0;j<across;j++){
    const r=164+j*2.3+j*j*.016;
    for(let i=0;i<around;i++) {
      const a=i*tau/around, sx=Math.sin(a), sz=-Math.cos(a);
      const x=sx*r,z=sz*r;
      let u=x+30*noise(x*.013,z*.013),v=z+26*noise(z*.012,x*.012);
      const k=(j*around+i)*3;
      const gap=1-.66*smooth(.917,.999,sx*sunVec.x+sz*sunVec.z+.022);
      let ridges=0,weight=.6;
      for(let f=0;f<5;f++) {
        const spine=1-Math.abs(noise(u*.015,v*.015)*2-1);
        ridges+=weight*spine*spine;
        weight*=.51;
        const w=u*1.75+v*1.14;
        v=v*1.75-u*1.14; u=w;
      }
      const base = smooth(164,355,r)*(.20+1.04*noise(x*.004+.4,z*.004+3.8));
      const near=13*noise(x*.037,z*.037)+9*noise(x*.018,z*.018);
      const y=gap*base*(22+88*ridges) + near*smooth(166,258,r)-.65;
      positions[k]=x;
      positions[k+1]=y;
      positions[k+2]=z;
    }
  }
  function sample(x,z) {
    const r=Math.hypot(x,z),a=Math.atan2(x,-z);
    const i=Math.round(a*around/tau)&(around-1);
    const j=Math.round((Math.sqrt(Math.max(0,5.29+.064*(r-164)))-2.3)/.032);
    return j>=0 && j<across ? positions[(j*around+i)*3+1]:0;
  }
  const norm=new Float32Array(positions.length),ao=new Float32Array(around*across);
  const a=new T.Vector3(),b=new T.Vector3();
  for(let j=0;j<across;j++)for(let i=0;i<around;i++){
    const k=(j*around+i)*3;
    const x=positions[k], y=positions[k+1], z=positions[k+2];
    const l=(j*around+((i-1)&1023))*3,r=(j*around+((i+1)&1023))*3;
    const m=Math.max(i*3,k-around*3),n=Math.min(((across-1)*around+i)*3,k+around*3);
    a.set(positions[r]-positions[l],positions[r+1]-positions[l+1],positions[r+2]-positions[l+2]);
    b.set(positions[n]-positions[m],positions[n+1]-positions[m+1],positions[n+2]-positions[m+2]);
    a.cross(b).normalize().toArray(norm,k);
    const concave=positions[r+1]+positions[l+1]+positions[n+1]+positions[m+1]-4*y;
    let cover=0;
    for(let d=5;d<140;d*=1.59) {
      const h=sample(x+sunVec.x*d,z+sunVec.z*d);
      cover=Math.max(cover,(h-y)/d-sunVec.y);
    }
    ao[k/3]=(1-.83*smooth(.06,.51,cover))*(1-.29*smooth(0,14,concave));
  }
  const mat=new T.ShaderMaterial({
    uniforms:{sunVec:{value:sunVec},sand:{value:tex},terrainTint:{value:terrainTint},frost,arena},
    vertexShader: /*glsl*/`
      varying vec3 wp,wn;
      attribute float visibility;
      uniform float arena;
      varying float ao;
      void main(){
        wp=position;wn=normal;ao=visibility;
        wp.y*=1.-arena*.44;
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }
    `,
    fragmentShader: /*glsl*/`
      uniform sampler2D sand;
      varying vec3 wn;
      varying float ao;
      ${fogGLSL}
      ${dunesGLSL}
      void main(){
        vec2 uv=wp.xz+vec2(.43,-.79)*wp.y;
        vec2 fleck=texture2D(sand,uv*.007).rg;
        vec2 gran=texture2D(sand,uv*.036).rg;
        vec3 face=normalize(cross(dFdx(wp),dFdy(wp)));
        vec3 n=normalize(mix(wn,face,.13)+vec3(gran.x-.5,0.,gran.y-.5)*.29);
        float light=max(0.,dot(n,sunVec)) * ao;
        float cover=smoothstep(.49,.95,n.y+fleck.r*.35-.13);
        float bands=sin(wp.y*1.72+wp.x*.09+fleck.g*10.);
        vec3 rock=vec3(.032,.017,.017)*(.5+.69*n.y)+vec3(.359,.195,.092)*light;
        vec3 dune=vec3(.109,.045,.022)+vec3(.51,.298,.125)*light;
        vec3 col=mix(rock,dune,cover);
        col*=.66+.42*fleck.r+.23*gran.g+.035*bands;
        col*=.82+.18*ao;
        if(arena>.5){
          vec3 faces=vec3(.108,.078,.081)*(.98+.38*n.y)+vec3(.47,.29,.16)*light;
          vec3 shelf=vec3(.295,.175,.105)+vec3(.41,.31,.225)*light;
          col=mix(faces,shelf,cover)*(.74+.41*fleck.r+.17*gran.g+.078*bands)*(.82+.18*ao);
        }
        if(wp.y<6.)col=mix(sandSurface(),col,smoothstep(0.,6.,wp.y));
        gl_FragColor=vec4(atmosphere(col),1.);
        #include <colorspace_fragment>
      }
    `
  });
  const indices=[];
  for(let j=0;j<across-1;j++)for(let i=0;i<wedge;i++){
    const k=j*(wedge+1)+i;
    indices.push(k,k+1,k+wedge+1,k+1,k+wedge+2,k+wedge+1);
  }
  for(let sector=0;sector<around;sector+=wedge) {
    const p=[],n=[],v=[];
    for(let j=0;j<across;j++)for(let i=sector;i<=sector+wedge;i++){
      const k=(j*around+(i%around))*3;
      p.push(positions[k],positions[k+1],positions[k+2]);
      n.push(norm[k],norm[k+1],norm[k+2]);
      v.push(ao[k/3]);
    }
    const geo=new T.BufferGeometry();
    geo.setIndex(indices);
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(n,3));
    geo.setAttribute('visibility',new T.Float32BufferAttribute(v,1));
    scene.add(new T.Mesh(geo,mat));
  }
}

function boulders(scene,sunVec) {
  const rocks=[],rand=randomSequence(3556);
  const N=2048,pixels=new Uint8Array(N*N).fill(255);
  const base=new T.IcosahedronGeometry(1,3).attributes.position;
  const crust=new T.IcosahedronGeometry(1,0).attributes.position;
  const pos=[],col=[];
  function add(x,z,r,h) {
    const src=r>1 ? base:crust;
    const dx=.75+rand()*.43,dz=.71+rand()*.45;
    const slant=rand()*.4-.2,seed=rand()*95;
    for(let i=0;i<src.count;i++) {
      const a=src.getX(i),b=src.getY(i),c=src.getZ(i);
      const grit=noise(a*2.71+b*.32+seed,c*2.3+b*1.42);
      const size=.88+.27*grit;
      const y=h*(Math.min(.85,b)+slant*a)*size;
      pos.push(x+r*a*size*dx,y,z+r*c*size*dz);
      const l=(.67+grit*.52)*(.42+.58*smooth(-.06,.69,b));
      col.push(.186*l,.067*l,.032*l);
    }
    const scale=N/400, x0=(x+200)*scale,z0=(z+200)*scale;
    const reach=h*scale/sunVec.y, rw=r*scale;
    for(let j=Math.floor(z0-rw*1.5);j<z0+rw*1.5+reach;j++){
      for(let i=Math.floor(x0-rw*1.5-reach);i<x0+rw*1.5;i++) {
        if(i<0||j<0||i>=N||j>=N)continue;
        const a=i+.5-x0,b=j+.5-z0;
        const proj=Math.max(0,b*(-sunVec.z)-a*sunVec.x);
        const cross=b*sunVec.x-a*sunVec.z;
        const d=Math.sqrt((cross*cross+Math.min(0,b*(-sunVec.z)-a*sunVec.x)**2)/(rw*rw)+proj*proj/(rw*rw+reach*reach));
        pixels[j*N+i]=Math.min(pixels[j*N+i],Math.round(255*smooth(.78,1.19,d)));
      }
    }
  }
  function cluster(x,z,r) {
    rocks.push({x,z,r});
    add(x,z,r,r*(.51+rand()*.69));
    for(let i=0;i<11;i++) {
      const a=rand()*tau,d=r*(1+rand()*.66),w=r*(.024+.19*Math.pow(rand(),3));
      add(x+d*Math.sin(a),z+d*Math.cos(a),w,w*(.44+rand()*.66));
    }
  }
  cluster(-28,-48,4.3);cluster(33,-61,4.7);cluster(-41,-22,5.2);
  for(let i=0;i<64;i++){
    const a=tau*rand(), d=60+rand()*101;
    const x=Math.cos(a)*d,z=Math.sin(a)*d,r=2+rand()*6.2;
    if((Math.abs(x)<16 && z<0)||rocks.some(b=>Math.hypot(b.x-x,b.z-z)<(r+b.r)*1.56))continue;
    cluster(x,z,r);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
  geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true}));
  mesh.receiveShadow=true;
  scene.add(mesh);
  const tex=new T.DataTexture(pixels,N,N,T.RedFormat);
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
  tex.generateMipmaps=true;tex.needsUpdate=true;
  return {rocks,tex,mesh};
}

// Single draw call for broad contact shadows. The directional depth map
// supplies limbs and hard edges, while this layer gives the feet weight.
function contactShadows(scene) {
  const size=17;
  const geo=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2);
  const alpha=new T.InstancedBufferAttribute(new Float32Array(size),1);
  geo.setAttribute('strength',alpha);
  const mat=new T.ShaderMaterial({
    depthWrite:false,transparent:true,
    vertexShader: /*glsl*/`
      attribute float strength;
      varying float opacity;
      varying vec2 point;
      void main(){
        opacity=strength;
        point=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: /*glsl*/`
      varying vec2 point;
      varying float opacity;
      void main(){
        float r=max(0.,1.-dot(point,point));
        gl_FragColor=vec4(.051,.021,.018,opacity*r*r*r);
      }
    `
  });
  const mesh=new T.InstancedMesh(geo,mat,size);
  mesh.renderOrder=-8;
  mesh.frustumCulled=false;
  scene.add(mesh);
  const transform=new T.Matrix4();
  return (x,z,h,foes) => {
    mesh.count=0;
    function add(px,pz,py,r){
      if(py>4 || mesh.count>=size)return;
      const f=clamp(py/4);
      const width=r*(1+.56*f);
      transform.makeScale(width,1,width*.88).setPosition(px,.017,pz);
      mesh.setMatrixAt(mesh.count,transform);
      alpha.setX(mesh.count++,.41*(1-f)*(1-f));
    }
    add(x,z,h,2.88);
    for(const p of foes)add(p.x,p.z,p.y||0,2.43);
    mesh.visible=mesh.count!==0;
    mesh.instanceMatrix.needsUpdate=alpha.needsUpdate=true;
  };
}

function makeRain(scene) {
  const sequence=randomSequence(437);
  const positions=[];
  for(let i=0;i<1200;i++){
    const x=sequence()*52-26,z=sequence()*52-26,y=sequence()*24;
    positions.push(x,y,z,x,y,z);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{clock:{value:0}},
    vertexShader:`
      uniform float clock;
      varying float alpha;
      void main() {
        vec3 drop=position;
        float tail=mod(float(gl_VertexID),2.);
        drop.y=mod(drop.y-clock*21.,24.)-.7;
        drop.x+=.22*drop.y-.17*tail;
        drop.y-=.75*tail;
        vec4 eye=modelViewMatrix*vec4(drop,1.);
        alpha=(.06+.29*tail)*smoothstep(1.8,6.,-eye.z);
        gl_Position=projectionMatrix*eye;
      }
    `,
    fragmentShader:`
      varying float alpha;
      void main(){ gl_FragColor=vec4(.65,.8,1.,alpha); }
    `
  });
  const rain=new T.LineSegments(geometry,material);
  rain.frustumCulled=false;
  scene.add(rain);
  return rain;
}

export function createDesert(scene,renderer) {
  const tex=makeSandTexture();
  const sunVec=new T.Vector3(.43,.21,-1).normalize();
  const sun=new T.DirectionalLight(0xffe2bf,2.34);
  sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  const width=39;
  Object.assign(sun.shadow.camera, {left:-width,right:width,top:width,bottom:-width,near:1,far:260});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias=-.00012;
  sun.shadow.normalBias=.046;
  const ambient=new T.HemisphereLight(0xecf1ff,0xe8aa8a,.78);
  scene.add(sun,sun.target,ambient);
  scene.environment=environment(sunVec);
  scene.environmentIntensity=.69;
  scene.fog=new T.FogExp2(0xb98967,.0034);
  const field=boulders(scene,sunVec);
  const terrainTint=new T.Vector3(1,1,1);
  const frost={value:0},arena={value:0},rain=makeRain(scene),relays=createRelays(scene,field.rocks);
  const palette={
    arena,horizon:{value:new T.Vector3()},zenith:{value:new T.Vector3()},
    disc:{value:new T.Vector3()},night:{value:0}
  };
  const groundMesh=ground(scene,tex,sunVec,field.tex,terrainTint,frost,arena);
  mountains(scene,tex,sunVec,terrainTint,frost,arena);
  sky(scene,tex,sunVec,palette);
  function lighting(time='day'){
    const night=time==='night'||time==='rain', sunset=time==='sunset',snow=time==='snow';
    arena.value=time==='arena'?1:0;relays.visible=!!arena.value;
    rain.visible=time==='rain';
    frost.value=snow?1:0;
    palette.night.value=night?1:0;
    palette.horizon.value.fromArray(snow?[.55,.78,1]:night?[.028,.067,.16]:sunset?[.85,.26,.143]:[.843,.614,.311]);
    palette.zenith.value.fromArray(snow?[.050,.19,.44]:night?[.003,.009,.036]:sunset?[.091,.048,.152]:[.123,.136,.173]);
    palette.disc.value.fromArray(snow?[.44,.62,.84]:night?[.016,.045,.108]:sunset?[1,.45,.21]:[1,.70,.31]);
    terrainTint.fromArray(night?[.121,.39,1.42]:sunset?[1.05,.71,.86]:[1,1,1]);
    field.mesh.material.color.setHex(snow?0xaee5ff:0xffffff);
    sun.color.setHex(snow?0xe4f8ff:night?0x96c8ff:sunset?0xffbd91:0xffe2bf);
    sun.intensity=night?1.15:2.34;
    ambient.color.setHex(night?0x94b7ff:0xecf1ff);
    ambient.groundColor.setHex(snow?0xadcff4:night?0x605891:0xe8aa8a);
    scene.environmentIntensity=night?.42:.69;
    scene.fog.color.setHex(snow?0xb5cfe6:night?0x263858:sunset?0xa05a53:0xb98967);
    ambient.intensity=.78;
    if(arena.value){
      palette.horizon.value.set(.745,.784,.82);palette.zenith.value.set(.049,.204,.492);
      palette.disc.value.set(.53,.438,.339);
      field.mesh.material.color.setRGB(1.7,2.15,2.65);
      sun.color.setHex(0xffedcf);sun.intensity=2.71;
      ambient.color.setHex(0xa4cbff);ambient.groundColor.setHex(0xf9c197);ambient.intensity=1.21;
      scene.fog.color.setHex(0xb7b9c3);scene.environmentIntensity=.84;
    }
  }
  lighting();
  const contacts=contactShadows(scene);
  const lightDir=new T.Vector3(.43,.455,-1).normalize();
  const side=new T.Vector3(-lightDir.z,0,lightDir.x).normalize();
  const up=new T.Vector3().crossVectors(lightDir,side);
  const step=width*2/sun.shadow.mapSize.width;
  const center=sun.target.position;
  function update(x,z,time,height=100,enemies=[]){
    if(rain.visible){
      rain.position.set(x,0,z);
      rain.material.uniforms.clock.value=time;
    }
    // Align in shadow-camera space so the texels remain stable while panning.
    center.set(x,4,z);
    const a=center.dot(side),b=center.dot(up);
    center.addScaledVector(side,Math.round(a/step)*step-a);
    center.addScaledVector(up,Math.round(b/step)*step-b);
    sun.position.copy(center).addScaledVector(lightDir,132);
    contacts(x,z,height,enemies);
  }
  update(0,0,0);
  return {update,rocks:field.rocks,sun,lighting,groundMesh,rockMesh:field.mesh};
}
