import * as T from 'three';
import {panels} from './mission-markers.js';

// Rock colour, bedding and weathering all stay anchored to world coordinates.
// Neighbouring outcrops share a mesh and the same generated stone grain.
function rockFormations(parent,ice = false) {
  const vertices = [], colors = [], faces = [], uv = [];
  const color = new T.Color();
  let seed = 82571;
  const random = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  function vertex(x,y,z,tint,brightness,flat = false) {
    vertices.push(x,y,z);
    color.set(tint).multiplyScalar(brightness).toArray(colors,colors.length);
    uv.push(x*.066+z*.046,flat ? z*.12 : y*.084+.023*Math.sin(x+z*.35));
    return vertices.length/3-1;
  }
  function connect(a,b,reverse=false) {
    for (let i=1;i<a.length;i++) {
      if (reverse) faces.push(a[i-1],b[i-1],a[i],b[i-1],b[i],a[i]);
      else faces.push(a[i-1],a[i],b[i-1],b[i-1],a[i],b[i]);
    }
  }
  function column(x,z,radius,bottom,height,overhang=1) {
    const sides = 19;
    const waviness = Array.from({length:sides},()=>.83+random()*.31);
    const shift = random()*3;
    const tilt = random()-.5;
    const crown = overhang*(ice ? .21+.32*random() : .58+.5*random());
    const lip = .66+.18*random();
    const profiles = [
      [0,1.32,.56],[.21,1.1,.78],[.45,.92,.87],[.53,.98,.77],
      [.61,.91,.87],[lip,.8,.66],[lip+.047,crown,.69],[.92,crown*1.04,1.09],
      [.976,crown,1.15],[1,crown*.91,1.14],[1,.006,1.07]
    ];
    let last;
    for (const [level,scale,shade] of profiles) {
      const ring = [];
      for (let j=0;j<=sides;j++) {
        const angle = j*2*Math.PI/sides;
        const r = radius*scale*waviness[j%sides]*(1+.057*Math.sin(angle*4+shift+level*9));
        const y = bottom+height*level+Math.sin(angle*3+shift)*r*.092+Math.cos(angle)*r*.12;
        const stone = level >= .976 ? 0xb76e43 : 0x99512f;
        const frost = level > .83 ? 0xe9faff : level > .57 ? 0x9ccfe7 : 0x5287ac;
        ring.push(vertex(x+Math.sin(angle)*r+level*tilt*radius,y,z+Math.cos(angle)*r,
          ice ? frost : stone,shade*(.89+.19*random()),level===1));
      }
      if (last) connect(last,ring);
      last = ring;
    }
  }
  function build() {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(faces);
    geo.computeVertexNormals();
    const size = 192;
    const grain = new Uint8Array(size*size*4);
    for (let i=0;i<size*size;i++) {
      const u = (i%size)/size*2*Math.PI, v = Math.floor(i/size)/size*2*Math.PI;
      const bed = v+.14*Math.sin(u*2)+.02*Math.sin(u*13+v);
      const lines = 13*Math.cos(bed*4)+7*Math.sin(bed*16)+9*Math.sin(3*u+5*v);
      const value = T.MathUtils.clamp(187+lines+64*random(),0,255);
      grain.set([value,value,value,255],i*4);
    }
    const map = new T.DataTexture(grain,size,size);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.generateMipmaps = map.needsUpdate = true;
    map.minFilter = T.LinearMipMapLinearFilter;
    map.magFilter = T.LinearFilter;
    const mesh = new T.Mesh(geo,new T.MeshStandardMaterial({
      vertexColors:true,map,roughness:1,flatShading:true,side:T.DoubleSide
    }));
    mesh.receiveShadow = mesh.castShadow = true;
    parent.add(mesh);
  }
  return {vertex,connect,column,build};
}

function widthAt(z,narrow) {
  const island = Math.sqrt(Math.max(0,16*16-Math.min(z*z,(z+56)*(z+56))));
  const ridge = z > -56 && z < 0 ? (narrow ? 2.8 : 5.25)+.33*Math.sin(z*.44) : 0;
  return Math.max(ridge,island);
}

function lavaFlow(group) {
  const time = {value:0};
  const surface = new T.Mesh(new T.CircleGeometry(132,96).rotateX(-Math.PI/2),
    new T.ShaderMaterial({
      uniforms:{time},
      vertexShader:`
        varying vec2 uvRock;
        void main(){
          uvRock = position.xz;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        uniform float time;
        varying vec2 uvRock;
        float hash(vec2 p) {
          vec3 h = fract(p.xyx * vec3(.1031,.11369,.13787));
          h += dot(h,h.yzx + 19.19);
          return fract((h.x+h.y)*h.z);
        }
        float noise(vec2 p) {
          vec2 f = fract(p), i = floor(p);
          f = f*f*(3.-2.*f);
          return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                     mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
        }
        void main(){
          vec2 p = uvRock * vec2(.19,.32) + vec2(.07,-.2)*time;
          p += vec2(noise(p-.07*time),noise(p.yx+.09*time));
          float crust = noise(p*.7)*.55 + noise(p*2.)*.32 + noise(p*6.)*.13;
          float channel = 1.-smoothstep(.01,.18,abs(crust-.51));
          vec3 c = mix(vec3(.14,.017,.021),vec3(.91,.12,.025),channel);
          c += vec3(.24,.62,.17)*pow(channel,4.);
          c = mix(c,vec3(.41,.17,.085),smoothstep(52.,132.,length(uvRock)));
          gl_FragColor = vec4(c,1.);
        }`
    }));
  surface.position.y = -9;
  group.add(surface);
  const light = new T.PointLight(0xff4818,145,41,1.35);
  light.position.set(0,-3,-22);
  group.add(light);
  const motes = new T.BufferGeometry();
  const points = [];
  for (let i=0;i<240;i++) {
    const x = (i%2 ? 1 : -1)*(9+21*Math.sin(i*3.7)**2);
    points.push(x,18*Math.sin(i*27),.39*i-78);
  }
  motes.setAttribute('position',new T.Float32BufferAttribute(points,3));
  const embers = new T.Points(motes,new T.ShaderMaterial({
    uniforms:{time},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float time;
      varying float strength;
      void main(){
        float phase = fract(position.y + time*(.09+.038*sin(position.z)));
        vec3 p = position;
        p.y = -8.+phase*17.;
        p.x += 1.5*sin(time+position.z+phase*6.);
        vec4 view = modelViewMatrix*vec4(p,1.);
        strength = 1.-smoothstep(.26,1.,phase);
        gl_Position = projectionMatrix*view;
        gl_PointSize = clamp(82./-view.z,1.,8.);
      }`,
    fragmentShader:`
      varying float strength;
      void main(){
        float glow = max(0.,1.-2.*length(gl_PointCoord-.5));
        gl_FragColor=vec4(1.,.4,.06,glow*strength);
      }`
  }));
  group.add(embers);
  return t => {
    time.value = t;
    light.intensity = 145+19*Math.cos(t*2.5)+18*Math.sin(t*7);
  };
}

function makeMesa(group,field,lava) {
  const rocks = rockFormations(group);
  const edges = [[],[]];
  let last;
  for (let step=0;step<=176;step++) {
    const z = -72+step*.5;
    const halfWidth = widthAt(z,!lava);
    const row = [];
    for (let i=0;i<=32;i++) {
      const f = (i-16)/16;
      const x = f*Math.max(0,halfWidth+.34*Math.sin(z*1.55));
      const rim = Math.abs(f)**14;
      const y = -.004-.34*rim;
      const shade = .93+.068*Math.sin(4*x+2*z)+.088*Math.cos(.92*x-.42*z)-.18*rim;
      row.push(rocks.vertex(x,y,z,0xad633b,shade,true));
    }
    if (last) rocks.connect(last,row,true);
    edges[0].push(row[0]);
    edges[1].push(row[32]);
    last = row;
  }
  for (const [index,edge] of edges.entries()) {
    let upper = edge;
    for (const [depth,scale,tone] of [[1.1,1.04,1],[2.3,.98,.75],[3.4,.86,.7],
      [5.8,.74,.46],[8,.79,.59],[11,.73,.73],[13,.75,.53],[18,.77,.45],[23,.86,.38]]) {
      const lower = edge.map((_,i)=>{
        const z = -72+i*.5;
        const x = widthAt(z,!lava)*scale+.51*Math.sin(z*1.55+depth*.2)+.41*Math.cos(z*.78-depth*.34);
        return rocks.vertex((index ? 1 : -1)*x,-depth+.3*Math.cos(z*.7),z,0x9d5632,tone);
      });
      rocks.connect(upper,lower,!index);
      upper = lower;
    }
  }
  for (const sign of [-1,1]) {
    for (let i=0;i<9;i++) {
      const x = sign*(23+13*Math.abs(Math.cos(i*2.8+sign)));
      rocks.column(x,19-i*13,3.2+3.4*Math.abs(Math.sin(i)), -22,16+11*Math.sin(i*3.52+sign),1.27);
    }
  }
  rocks.column(-11,-89,9,-22,28,1.4);
  rocks.column(15,-99,6,-22,33,1.25);
  // Join the lowered valley floor to the existing mountain ring at its original elevation.
  let inner;
  for (let i=0;i<=16;i++) {
    const rim = [];
    for (let j=0;j<=240;j++) {
      const a = Math.PI*j/120;
      const radius = 112+i*3.75;
      const roughness = Math.sin(a*23+i*.41)+.54*Math.sin(a*45+i*.86);
      const y = -22+Math.min(23,i*1.77)+Math.sin(i*Math.PI/16)*roughness*.84;
      rim.push(rocks.vertex(radius*Math.sin(a),y,radius*Math.cos(a),0x874731,.86+.06*roughness));
    }
    if (inner) rocks.connect(inner,rim,true);
    inner = rim;
  }
  rocks.build();
  const floor = [field.groundMesh,field.rockMesh].filter(Boolean);
  const heights = floor.map(mesh=>mesh.position.y);
  for (const mesh of floor) mesh.position.y = -21;
  return {
    update:lava ? lavaFlow(group) : null,
    collide(pos,radius) {
      pos.z = T.MathUtils.clamp(pos.z,-72+radius,16-radius);
      const width = widthAt(pos.z,!lava)-radius;
      pos.x = T.MathUtils.clamp(pos.x,-width,width);
    },
    restore() {
      floor.forEach((mesh,i)=>{mesh.position.y = heights[i]});
    }
  };
}

function addObstacles(field,obstacles) {
  const before = field.rocks;
  field.rocks = before.concat(obstacles);
  return {restore() { field.rocks = before; }};
}

function driftingSnow(group) {
  const time = {value:0};
  const snow = new T.BufferGeometry();
  const flakes = new Float32Array(2400*3);
  for (let i=0;i<flakes.length;i++) {
    const seed = Math.sin((i+1)*71.23)*13517;
    flakes[i] = (seed-Math.floor(seed))*84;
  }
  snow.setAttribute('position',new T.BufferAttribute(flakes,3));
  const fall = new T.Points(snow,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time},
    vertexShader:`
      uniform float time;
      varying float alpha;
      void main(){
        float id = position.y+.34*position.z;
        vec3 p = position;
        p.y -= (2.8+.91*cos(id))*time;
        p.x += time*1.27+.64*sin(time*1.17+id);
        p.z += .71*time;
        vec3 volume = vec3(84.,42.,84.);
        p = mod(p-cameraPosition+.5*volume,volume)-.5*volume+cameraPosition;
        vec4 view = viewMatrix*vec4(p,1.);
        float depth = -view.z;
        alpha = smoothstep(1.5,6.,depth)*(1.-smoothstep(18.,40.,depth))*smoothstep(.05,1.5,p.y);
        gl_PointSize = clamp((47.+23.*sin(id))/depth,1.1,5.4);
        gl_Position = projectionMatrix*view;
      }`,
    fragmentShader:`
      varying float alpha;
      void main(){
        float flake = 1.-smoothstep(.08,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(.88,.97,1.,alpha*flake*.88);
      }`
  }));
  fall.frustumCulled = false;
  group.add(fall);
  return t => { time.value = t; };
}

function makeCliffs(group,field,ice) {
  const rocks = rockFormations(group,ice);
  const iceSpurs = ice ? panels(group,false,new T.OctahedronGeometry(1)) : null;
  const obstacles = [];
  for (const side of [-1,1]) {
    for (let i=0;i<8;i++) {
      const x = side*(23+4*Math.sin(i*1.73+side));
      const z = -46-i*14 + 4*side;
      const r = 4.9+1.43*Math.cos(i*3+side);
      const h = (ice ? 24 : 11)+10*Math.sin(i*2.6+side)**2;
      rocks.column(x,z,r,-3,h,1.11);
      obstacles.push({x,z,r:r*1.15});
      rocks.column(x+side*12,z+3,r*1.65,-3,(ice?34:18)+7*Math.sin(i*5+side),1.02);
      if (ice) {
        for (let j=0;j<3;j++) {
          const height = 8+5*Math.sin(i*2+j+side);
          iceSpurs.add(j===1?0xd8f7ff:0x99d5f2,x-side*3,height*.71,z+5-4*j,
            2.4,height,3.3,side*(j-1)*.25,i);
        }
      }
    }
  }
  rocks.column(0,-172,16,-2,14,1.35);
  rocks.build();
  const terrain = addObstacles(field,obstacles);
  if (iceSpurs) {
    iceSpurs.build();
    terrain.update = driftingSnow(group);
  }
  return terrain;
}

function makeMine(group,field) {
  const rocks = rockFormations(group);
  const obstacles = [];
  for (let i=-6;i<=6;i++) {
    const x = 10*i;
    const z = -68+.34*Math.abs(x)+5*Math.sin(i*2.3);
    const r = 9+2*Math.cos(i);
    rocks.column(x,z,r,-5,22+9*Math.cos(i*2.57),.91);
    obstacles.push({x,z,r});
  }
  rocks.build();
  const steel = panels(group), lights = panels(group,true);
  const iron = 0x33303a, rust = 0xa34823, strut = 0xc48147;
  // A timbered adit, paired headframes and a disused rail spur.
  steel.add(0x100e14,0,6.2,-52,16,12.4,4);
  steel.add(iron,0,12.45,-49.8,18.3,1.6,4.2);
  for (const sign of [-1,1]) {
    steel.add(strut,sign*7.23,6.1,-48,1.3,12.4,1.7);
    steel.add(rust,sign*6,10.85,-47.8,5.9,.7,1.33,sign*.74);
    lights.add(0xffb14b,sign*6.14,8.35,-47,.54,.84,.51);
    const x = sign*25;
    const z = -45;
    for (let k=0;k<4;k++) {
      const y = 2.35+k*4.7;
      steel.add(iron,x,y,z,10,.64,4.9);
      for (const dir of [-1,1]) {
        steel.add(rust,x+dir*4,8.8,z,1,17.6,3);
        steel.add(strut,x,y-2,z+2.54,9.25,.38,.48,dir*.47);
      }
    }
    steel.add(rust,x,17.55,z,12,1.4,6);
    lights.add(0xff8427,x,18.35,z,.8,.95,.8);
    obstacles.push({x,z,r:5.4});
    steel.add(iron,sign*1.41,.105,-35,.25,.21,29);
    obstacles.push({x:sign*4,z:-51,r:5.3});
  }
  for (let i=0;i<18;i++) steel.add(0x784328,0,.049,-48+i*1.56,4.51,.098,.45);
  for (let i=-3;i<=3;i++) {
    steel.add(0xf0ad38,2.28*i,12.45,-47.5,1.1,1.5,.2,-.43);
  }
  steel.build();
  lights.build();
  const terrain = addObstacles(field,obstacles);
  terrain.collide = (pos,radius) => {
    const x = Math.abs(pos.x);
    if (x < 66) pos.z = Math.max(pos.z,-47+.28*Math.max(0,x-15)+radius);
  };
  return terrain;
}

export function makeTerrain(group,field,place,flight) {
  if (place === 'arena' || place === 'lava') return makeMesa(group,field,place==='lava');
  if (place === 'mine') return makeMine(group,field);
  if (place === 'cliff') return makeCliffs(group,field,flight);
  return null;
}
