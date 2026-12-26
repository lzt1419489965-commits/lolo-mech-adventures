import * as T from 'three';

const CYAN = 0x54f3ff;
const HALF_TURN = Math.PI;

// Collect rigid panels by material so the towers and moving beacons are inexpensive to draw.
export function panels(group, luminous = false, geometry = new T.BoxGeometry()) {
  const boxes = [];
  function add(color, x, y, z, width, height, depth, rz = 0, ry = 0, rx = 0) {
    const matrix = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz));
    matrix.scale(new T.Vector3(width,height,depth)).setPosition(x,y,z);
    boxes.push({matrix, color:new T.Color(color)});
  }
  function build() {
    const material = luminous
      ? new T.MeshBasicMaterial()
      : new T.MeshStandardMaterial({metalness:.58, roughness:.47});
    const mesh = new T.InstancedMesh(geometry,material,boxes.length);
    boxes.forEach(({matrix,color},i) => {
      mesh.setMatrixAt(i,matrix);
      mesh.setColorAt(i,color);
    });
    mesh.castShadow = mesh.receiveShadow = !luminous;
    group.add(mesh);
    return mesh;
  }
  return {add,build};
}

function band(parent, radius, tube, color, start = 0, arc = Math.PI * 2) {
  const geometry = new T.RingGeometry(radius-tube,radius,80,1,start,arc);
  const mesh = new T.Mesh(geometry,new T.MeshBasicMaterial({color,side:T.DoubleSide}));
  parent.add(mesh);
  return mesh;
}

export function makeWarning(group) {
  const mesh = band(group,8,.28,0xff3c15);
  mesh.rotation.x = -Math.PI/2;
  mesh.visible = false;
  mesh.material.transparent = true;
  mesh.material.depthWrite = false;
  return mesh;
}

export function makeFlightRing(group,x,y,z,active) {
  const ring = new T.Group();
  ring.position.set(x,y,z);
  group.add(ring);
  const rim = band(ring,8.4,.31,0x5193b1);
  const pulse = band(ring,8.2,.15,0xc4faff);
  const dials = panels(ring,true);
  for (let i=0;i<32;i++) {
    const a = i*Math.PI/16;
    dials.add(i%4 ? 0xa4f4ff : 0xffcf64,Math.sin(a)*8.8,Math.cos(a)*8.8,0,
      i%4 ? .12 : .37,i%4 ? .44 : 1.32,.16,-a);
  }
  const marks = dials.build();
  marks.visible = pulse.visible = false;
  pulse.material.transparent = true;
  pulse.material.depthWrite = false;
  ring.activate = () => {
    rim.material.color.set(CYAN);
    marks.visible = pulse.visible = true;
  };
  ring.pulse = time => {
    const phase = time*1.15%1;
    pulse.scale.setScalar(.86+phase*.14);
    pulse.material.opacity = phase;
    marks.rotation.z = time*.19;
  };
  if (active) ring.activate();
  return ring;
}

export function makeCheckpoint(group,x,z,active) {
  const marker = new T.Group();
  group.add(marker);
  marker.position.set(x,0,z);
  const base = panels(marker), light = panels(marker,true);
  const rim = band(marker,8.4,.24,CYAN,0,HALF_TURN);
  const echo = band(marker,8.79,.064,0xb3ffff,0,HALF_TURN);
  for (const sign of [-1,1]) {
    const edge = 8.35*sign;
    base.add(0x202837,edge,.33,0,1.24,.66,2.68);
    base.add(0x526277,edge,1.63,0,.78,2.6,1.24);
    light.add(CYAN,edge,1.78,.64,.39,2.1,.06);
    // The three nested chevrons point in the direction of travel.
    for (let i=0;i<3;i++) light.add(CYAN,sign*1.02,.075,2.4+i*2.5,2.53,.06,.48,0,-sign*.57);
    for (let i=0;i<2;i++) light.add(0xc9ffff,sign*.84,6.8+i*.76,0,2,.27,.2,sign*.48);
    for (let i=0;i<5;i++) {
      const a = .33+i*.216;
      light.add(0xa2ffff,sign*Math.cos(a)*8.65,Math.sin(a)*8.65,0,.55,.12,.17,sign*a);
    }
  }
  base.build();
  const arrows = light.build();
  const pulse = band(marker,8.17,.16,0xe4ffff,0,HALF_TURN);
  pulse.material.transparent = true;
  pulse.material.depthWrite = false;
  marker.activate = () => {
    rim.material.color.set(CYAN);
    echo.visible = arrows.visible = pulse.visible = true;
  };
  marker.pulse = time => {
    const phase = (time*1.14)%1;
    pulse.scale.setScalar(.89+phase*.11);
    pulse.material.opacity = phase;
  };
  if (!active) {
    rim.material.color.set(0x39758f);
    echo.visible = arrows.visible = pulse.visible = false;
  }
  return marker;
}

function cityStandard(wall,stone,x,y) {
  stone.add(0xb8c9d8,x,y-2.9,-1,.13,7.4,.13);
  stone.add(0xebc062,x,y+.88,-1,.33,.37,.33);
  const cloth = new T.PlaneGeometry(1,1,24,10);
  const {position,uv} = cloth.attributes;
  const colors = new Float32Array(position.count*3);
  const color = new T.Color();
  for (let i=0;i<position.count;i++) {
    const u = uv.getX(i),v = uv.getY(i);
    const chevron = Math.abs(v-.5)*.55+u;
    const edge = v < .09 || v > .91;
    color.set(edge || chevron>.51 && chevron<.67 ? 0xffd083 : 0x1967b3);
    color.multiplyScalar(.89+.11*Math.sin(u*8)).toArray(colors,i*3);
  }
  cloth.setAttribute('color', new T.BufferAttribute(colors,3));
  const flag = new T.Mesh(cloth,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  flag.position.set(x,y,-1);
  flag.frustumCulled = false;
  wall.add(flag);
  return time => {
    for (let i=0;i<position.count;i++) {
      const u = uv.getX(i),v = uv.getY(i);
      const wave = Math.sin(9*u-4.8*time+.61*x);
      const notch = u*u*(1-2*Math.abs(v-.5));
      position.setXYZ(i,4.2*u-.91*notch,.5-2.39*(1-v)+u*(.24*wave-.39),u*.72*wave);
    }
    position.needsUpdate = true;
  };
}

export function makeFort(group,centerX = 13,centerZ = -33,yaw = -.63) {
  const wall = new T.Group();
  group.add(wall);
  wall.position.set(centerX,0,centerZ);
  wall.rotation.y = yaw;
  wall.updateMatrixWorld(true);
  const stone = panels(wall), lamps = panels(wall,true);
  const spires = panels(wall,false,new T.ConeGeometry(1,1,4).rotateY(Math.PI/4));
  const flags = [];
  const dark = 0x1b3158, steel = 0x4f75aa, gold = 0xc99551, pale = 0x9bbbe2;
  stone.add(dark,0,4.85,-2.55,25.8,9.7,4.2);
  stone.add(steel,0,9.65,-2,26.35,.6,5.35);
  stone.add(gold,0,9.1,-.16,26,.19,.64);
  stone.add(steel,0,4.45,-.24,10,8.9,.74);
  stone.add(dark,0,4.05,.14,8.7,8.1,.16);
  for (let i=0; i<8; i++) {
    stone.add(steel,0,.49+i*.94,.27,8.24,.79,.21);
    stone.add(0x454952,0,.49+i*.94,.38,7.76,.56,.12);
  }
  for (const sign of [-1,1]) {
    const x = sign*7.1;
    flags.push(cityStandard(wall,stone,sign*11.4,14));
    flags.push(cityStandard(wall,stone,sign*34.2,12));
    for (let bay=0;bay<6;bay++) {
      const cx = sign*(17+bay*8);
      const tower = bay%3===0;
      const height = tower ? 10.6 : 7.6;
      stone.add(dark,cx,height*.5,-3.3,8.1,height,5.3);
      stone.add(steel,cx,height*.48,-.49,7.31,height*.91,.57);
      stone.add(dark,cx,height*.53,-.11,6.48,.61,.32);
      stone.add(pale,cx,.59,-.35,8.1,1.18,1.51);
      for (const flank of [-1,1]) {
        stone.add(pale,cx+flank*3.44,height*.51,.12,.63,height,1.16);
        stone.add(steel,cx+flank*3.44,2.35,.94,.88,4.96,.78,0,0,-.25);
        lamps.add(0x67bbff,cx+flank*2.45,height*.73,-.05,.17,2.15,.18);
      }
      stone.add(pale,cx,height,-2.5,8.04,.5,6.67);
      for (let i=-1;i<=1;i++) {
        stone.add(steel,cx+i*2.63,height+.76,-.25,1.46,1.44,1.71);
        spires.add(pale,cx+i*2.63,height+1.85,-.25,1.08,1.04,1.18);
      }
      if (!tower) continue;
      // Sloped shoulders and staggered turrets behind the parapet.
      const crown = 14.5+(bay===0?1.6:0);
      stone.add(dark,cx,crown*.5,-8.6,8.76,crown,7.1);
      stone.add(steel,cx,crown*.5,-5.17,8.17,crown,.86);
      for (let k=-2;k<=2;k++) {
        const h = crown-Math.abs(k)*1.02;
        stone.add(pale,cx+k*1.51,h-2.4,-4.91,1.35,5.16,1.47);
        stone.add(dark,cx+k*1.51,h-3.25,-4.11,.78,2.91,.28);
        lamps.add(0x6adaff,cx+k*1.51,h-3.25,-3.94,.24,2.33,.09);
        spires.add(steel,cx+k*1.51,h+1.09,-4.94,1.01,2.24,1.09);
      }
    }
    stone.add(gold,sign*.13,3.87,.48,.15,7.74,.13);
    stone.add(steel,sign*4.48,4.04,.36,.67,8.08,.75);
    lamps.add(CYAN,sign*4.5,4.13,.76,.14,6.81,.06);
    stone.add(dark,x,6.1,-1.38,4.26,12.2,5.1);
    stone.add(steel,x,5.96,.68,3.72,11.92,1.52);
    stone.add(pale,x,6.25,1.49,2.97,10.7,.27);
    stone.add(dark,x,6.38,1.67,2.34,10.2,.24);
    stone.add(steel,x,6.45,1.81,1.46,9.3,.18);
    lamps.add(0x8bcfff,x,6.45,1.94,.14,8.4,.08);
    stone.add(steel,x,1,-.36,4.63,2,5.54);
    stone.add(gold,x,2.03,-.36,4.64,.21,5.57);
    stone.add(steel,x,11.69,-1.2,4.98,.83,6.51);
    stone.add(gold,x,12.2,-1.2,4.68,.19,6.24);
    stone.add(dark,x,12.9,-1.2,3.72,1.28,4.82);
    for (let j=-1;j<=1;j++) {
      lamps.add(CYAN,x+j*.99,12.88,1.24,.79,.42,.14);
      stone.add(steel,x+j*1.43,13.81,-1.2,.84,.65,4.91);
      spires.add(j===0?pale:steel,x+j*1.43,15.09,-1.2,1.04,j===0?4.32:2.92,3.58);
    }
    for (let i=0;i<3;i++) {
      stone.add(steel,sign*11.12,1.59+i*2.69,-.26,3.4,2.47,.93);
      stone.add(dark,sign*11.12,2.1+i*2.69,.22,2.9,.29,.17);
    }
    stone.add(pale,sign*11.32,10.24,-2.09,2.5,.77,4.66);
  }

  // An illuminated clock crowns the gate. The strip below it tracks actual gate integrity.
  const face = new T.Mesh(new T.CylinderGeometry(2.45,2.45,1.55,36),
    new T.MeshStandardMaterial({color:dark,metalness:.64,roughness:.35}));
  face.rotation.x = Math.PI/2;
  face.position.set(0,10.46,.33);
  wall.add(face);
  band(wall,2.45,.23,0xedb564).position.set(0,10.46,1.12);
  band(wall,2.13,.058,CYAN).position.set(0,10.46,1.13);
  for (let i=0;i<12;i++) {
    const angle = i*Math.PI/6;
    lamps.add(0xffd985,Math.sin(angle)*1.81,10.46+Math.cos(angle)*1.81,1.15,.13,.38,.09,-angle);
  }
  lamps.add(0xffe9b0,-.55,10.8,1.2,1.48,.19,.14,-.55);
  lamps.add(0xffe9b0,.54,10.98,1.21,1.74,.13,.14,.77);
  stone.build();
  lamps.build();
  spires.build();
  flags.forEach(wave=>wave(0));
  const bar = new T.Mesh(new T.BoxGeometry(8.08,.3,.22),new T.MeshBasicMaterial({color:CYAN}));
  bar.position.set(0,7.81,.66);
  wall.add(bar);

  const inverse = wall.matrixWorld.clone().invert();
  const target = new T.Vector3(0,0,1.45).applyMatrix4(wall.matrixWorld);
  const local = new T.Vector3();
  const bounds = new T.Box3(new T.Vector3(-61.2,0,-12.2),new T.Vector3(61.2,17.4,1.92));
  const ray = new T.Ray(), intersection = new T.Vector3();
  return {
    target,
    flashUntil:0,
    update(time, hp) {
      for (const wave of flags) wave(time);
      bar.scale.x = hp/100;
      bar.position.x = (bar.scale.x-1)*4.04;
      bar.material.color.set(time < this.flashUntil || hp <= 25 ? 0xff3921 : hp < 55 ? 0xffad19 : CYAN);
    },
    collide(pos,radius) {
      local.copy(pos).applyMatrix4(inverse);
      if (local.y > bounds.max.y) return;
      const xLimit = bounds.max.x+radius;
      const front = bounds.max.z+radius, rear = bounds.min.z-radius;
      if (Math.abs(local.x) >= xLimit || local.z >= front || local.z <= rear) return;
      if (xLimit-Math.abs(local.x) < Math.min(front-local.z,local.z-rear)) {
        local.x = Math.sign(local.x)*xLimit;
      } else {
        local.z = front-local.z < local.z-rear ? front : rear;
      }
      pos.copy(local).applyMatrix4(wall.matrixWorld);
    },
    adjustCamera(camera,focus) {
      ray.origin.copy(focus).applyMatrix4(inverse);
      ray.direction.copy(camera).applyMatrix4(inverse).sub(ray.origin);
      const length = ray.direction.length();
      ray.direction.normalize();
      if (!ray.intersectBox(bounds,intersection)) return;
      const distance = ray.origin.distanceTo(intersection);
      if (distance >= length) return;
      ray.at(Math.max(.85,distance-.28),camera).applyMatrix4(wall.matrixWorld);
    }
  };
}

export function releaseMarkers(group) {
  group.removeFromParent();
  group.traverse(obj => {
    if (obj.isInstancedMesh) obj.dispose();
    obj.geometry?.dispose();
    obj.material?.map?.dispose();
    obj.material?.dispose();
  });
}
