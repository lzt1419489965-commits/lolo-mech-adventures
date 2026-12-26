import * as T from 'three';
import asset from './pilihuo.json';
import carAsset from './pilihuo-car.json';

const {sin,cos,PI,max,min,abs}=Math;
const decode = str=>Uint8Array.from(atob(str),c=>c.charCodeAt(0));
let geometry;
function readParts(source){
  return source.groups.map(([joint,lit,vertices,indices])=>{
    const b=decode(vertices), d=new DataView(b.buffer), count=b.length/10;
    const pos=new Float32Array(count*3), nor=new Int8Array(count*3), rgb=new Float32Array(count*3);
    for(let i=0;i<count;i++){
      const off=i*10;
      for(let k=0;k<3;k++){
        pos[i*3+k]=d.getInt16(off+2*k,true)/4096;
        nor[i*3+k]=d.getInt8(off+6+k);
      }
      rgb.set(source.materials[b[off+9]],i*3);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(pos,3));
    g.setAttribute('normal',new T.BufferAttribute(nor,3,true));
    g.setAttribute('color',new T.BufferAttribute(rgb,3));
    const type=count<=65535?Uint16Array:Uint32Array;
    g.setIndex(new T.BufferAttribute(new type(decode(indices).buffer),1));
    g.computeBoundingSphere();
    return {joint,lit,g};
  });
}

// Geometry comes from the same Blender joints as the offline viewer and portrait.
export function createPilihuo(){
  const root=new T.Group(),bones={};
  const paint=new T.MeshStandardMaterial({vertexColors:true,metalness:.33,roughness:.316,envMapIntensity:.94});
  const lights=new T.MeshBasicMaterial({vertexColors:true});
  for(const [key,[parent,x,y,z]] of Object.entries({...asset.joints,...carAsset.joints})){
    const obj=bones[key]=new T.Group();
    obj.name=key;obj.position.set(x,y,z);(bones[parent]||root).add(obj);
  }
  geometry??=[...readParts(asset),...readParts(carAsset)];
  for(const {joint,lit,g} of geometry){
    const m=new T.Mesh(g,lit?lights:paint);
    m.castShadow=!lit;m.receiveShadow=!lit;bones[joint].add(m);
  }
  const {PiliHuo:mech,Torso,Head,ArmR,ArmL,ForearmR,ForearmL,HandR,Weapon}=bones;
  const vehicle=bones.PiliHuoCar;
  const wheels=['前轮R','前轮L','后轮R','后轮L'].map(k=>bones[k]);
  const scale=.586;
  // A right-handed grip keeps the pole anchored to the palm throughout the existing combat cycle.
  function pose(p){
    const t=p.morph,fold=min(1,t/.56);
    mech.visible=t<.56;vehicle.visible=!mech.visible;
    if(vehicle.visible){
      vehicle.scale.set(.8*(.875+.125*t),.8*(.546+.454*t),.8);
      vehicle.position.y=.016*p.run*sin(p.time*27);
      vehicle.rotation.set(0,0,-.069*p.bank);
      wheels.forEach((w,i)=>w.rotation.set(-p.phase*1.98,i<2?.19*p.bank:0,0,'YXZ'));
      paint.emissive.setRGB(.58*p.hurt,.13*p.hurt,.036*p.hurt);
      return;
    }
    const u=sin(PI*p.attack),v=sin(PI*p.skill),swing=p.combo===1?-1:1;
    const glide=(p.glide||0)*(1-fold),slide=p.slide||0;
    const stride=p.run*sin(p.phase),lift=abs(stride),idle=sin(2.537*p.time)*(1-p.run);
    const guard=p.block,lean=p.run*.116+u*.147+guard*.095+glide*(.32+.16*p.air);
    mech.scale.set(scale*(1+t*.18),scale*(1-t*.94),scale*(1+t*.2));
    mech.position.y=-.103*lift-.054*guard;
    Torso.position.y=4.6+.028*idle-.065*guard;
    Torso.rotation.set(-lean+.24*p.hurt,-.097*stride+.60*swing*u+.13*glide-.27*slide,-.041*stride-.09*slide,'YXZ');
    Head.rotation.set(.42*lean+.023*idle-.116*p.hurt,.053*stride-.17*u*swing+.2*slide,0);
    for(const k of ['R','L']){
      const side=k==='R'?1:-1,raise=max(0,side*cos(p.phase))*p.run;
      const thigh=bones['Thigh'+k],shin=bones['Shin'+k];
      thigh.rotation.x=side*stride*.46+.31*p.air+.5*fold+.293*raise+.207*guard+glide*(side===1?-.51:.39);
      thigh.rotation.z=glide*side*.139;
      shin.rotation.x=-.587*raise-.342*p.air-.439*fold-.37*guard-glide*(side===1?.27:.64);
      thigh.position.y=3.98+.137*raise;
    }
    ArmL.rotation.set(.49*stride+.412*u+.57*v+guard*.83+p.aim*.92,0,-.28*fold-.16*v-.018*idle);
    ForearmL.rotation.x=.38*p.aim+.61*guard+.25*u+.15*v;
    ArmR.rotation.set(-.219*stride+.186*u+.217*v+guard*.25,.157*u*swing,.22*fold+.128*v+.012*idle);
    ForearmR.rotation.x=.042*idle+guard*.186+.09*u;
    HandR.rotation.set(-.29*u,-.106*swing*u,.107*guard);
    Weapon.visible=fold<.57;
    ArmL.rotation.x+=glide*(p.aim*.58-.12);
    ArmL.rotation.z-=glide*.31;
    ArmR.rotation.x-=glide*.43;
    ArmR.rotation.z+=glide*.19;
    ForearmR.rotation.x+=glide*.22;
    Weapon.rotation.set(-1.24*u-1.51*v-.27*p.run-.24*guard-.64*glide,.23*u*swing,-.048+.345*swing*u+.56*guard+.23*glide,'YXZ');
    if(p.skill>0||p.attack>0){
      // Lift from the shoulder, brace the other arm, then follow through.
      // The shaft stays fixed in the palm. Counter-rotate for the elbow so
      // the cutting edge passes in front of the torso on the way down.
      const special=p.skill>0,t=special?p.skill:p.attack;
      const ease=(a,b)=>T.MathUtils.smoothstep(t,a,b);
      const ready=ease(0,special?.25:.20);
      const cut=special?ease(.335,.506):ease(.18,.47);
      const recover=1-ease(special?.63:.55,1);
      const load=ready*(1-cut), strike=cut*recover;
      const overhead=special||p.combo===2;
      const side=special?1:swing;
      Torso.rotation.y=-.097*stride+side*((overhead?-.42:-.66)*load+.68*strike);
      Torso.rotation.x+=.23*load-(overhead?.39:.14)*strike;
      Torso.rotation.z+=.17*side*load-.12*side*strike;
      Head.rotation.y=-.68*Torso.rotation.y;
      Head.rotation.x=-.45*Torso.rotation.x;
      ArmR.rotation.x+=(overhead?1.25:.38)*load+.24*strike;
      ArmR.rotation.z+=.18*load+.14*strike;
      ForearmR.rotation.x+=.36*load+.11*strike;
      ArmL.rotation.x+=.33*load-.38*strike;
      ArmL.rotation.z-=.41*load+.23*strike;
      const tilt=(overhead?.39:-1.04)*load-(overhead?1.98:1.37)*strike;
      Weapon.rotation.x=tilt-(ArmR.rotation.x+ForearmR.rotation.x+HandR.rotation.x+Torso.rotation.x)*ready*recover;
      Weapon.rotation.z=-.048+(overhead?-.13:-.57)*side*load+.29*side*strike;
      Weapon.rotation.y=side*(-.41*load+.24*strike);
    }
    paint.emissive.setRGB(.58*p.hurt,.13*p.hurt,.036*p.hurt);
  }
  return {root,pose,blade:Weapon,back:Torso};
}
