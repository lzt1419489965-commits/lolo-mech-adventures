import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const dark=0x202432, iron=0x595f70, trim=0xc4cfda, glass=0x0c2237;
const pi=Math.PI, sin=Math.sin, cos=Math.cos, both=[-1,1];
const joint=(parent,x=0,y=0,z=0)=>{
 const part=new T.Group();parent.add(part);part.position.set(x,y,z);return part;
};
function shape(parent,g,c,x,y,z,rx=0,ry=0,rz=0){
 const mesh=new T.Mesh(g,null);mesh.userData.col=c;
 mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,rz);parent.add(mesh);return mesh;
}
function box(parent,c,x,y,z,w,h,d,bevel=.05,...r){
 return shape(parent,bevel?new RoundedBoxGeometry(w,h,d,1,bevel):new T.BoxGeometry(w,h,d),c,x,y,z,...r);
}
function ball(parent,c,x,y,z,w,h,d,...r){
 return shape(parent,new T.SphereGeometry(1,16,10).scale(w,h,d),c,x,y,z,...r)
}
function rod(parent,c,a,b,r,R=r,sides=10){
 let u=new T.Vector3(...a),v=new T.Vector3(...b);
 let mesh=shape(parent,new T.CylinderGeometry(R,r,u.distanceTo(v),sides),c,...u.clone().lerp(v,.5).toArray());
 mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize());return mesh;
}
function fin(parent,c,x,y,z,pts,d,rz=0){
 const s=new T.Shape(pts.map(pt=>new T.Vector2(...pt)));
 const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:.022,bevelSize:.018,bevelSegments:1}).translate(0,0,-d/2);
 return shape(parent,g,c,x,y,z,0,0,rz);
}
// Group fixed parts on each moving joint into one draw.
function bake(root,metal=.55){
 const paint=new T.MeshStandardMaterial({vertexColors:true,metalness:metal,roughness:.32,envMapIntensity:1.18});
 const led=new T.MeshBasicMaterial({vertexColors:true});
 function finish(group){
  const pieces=[[],[]];
  for(const m of [...group.children]){
   if(!m.isMesh){finish(m);continue}
   m.updateMatrix();let g=m.geometry.index?m.geometry.toNonIndexed():m.geometry;
   g.applyMatrix4(m.matrix);g.deleteAttribute('uv');
   let c=new T.Color(m.userData.col),a=new Float32Array(g.attributes.position.count*3);
   for(let i=0;i<a.length;i+=3)c.toArray(a,i);
   g.setAttribute('color',new T.BufferAttribute(a,3));pieces[+(m.userData.col===0xff2450||m.userData.col===0x69eaff)].push(g);
   group.remove(m);m.geometry.dispose();
  }
  pieces.forEach((p,i)=>{
   if(!p.length)return;
   const m=new T.Mesh(mergeGeometries(p),i?led:paint);m.castShadow=!i;m.receiveShadow=true;
   group.add(m);for(const g of p)g.dispose();
  })
 }
 finish(root);return paint
}
const templates=new Map();
function cached(id,build){
 if(!templates.has(id)){
  const {root,motion,parts,paint}=build();let n=0;
  for(let p of parts)p.name='node'+n++;
  templates.set(id,{root,motion,n,paint});
 }
 const t=templates.get(id),root=t.root.clone(),paint=t.paint.clone();
 root.traverse(o=>{if(o.material===t.paint)o.material=paint});
 const joints=Array.from({length:t.n},(_,i)=>root.getObjectByName('node'+i));
 return {root,pose(p){t.motion(joints,p);paint.emissive.setRGB(p.hurt*.55,p.hurt*.16,p.hurt*.04)}}
}
export function beast(id=7){
 return cached(id,()=>{
 const c=[0xc99a3d,0x99a4b7,0x43495b,0x23884d][id-6];
 const ed=[0xf4cd6c,0xe2ebf1,0x77788a,0x88cc76][id-6];
 const root=new T.Group(),body=joint(root),parts=[body];
 ball(body,dark,0,-.15,.05,.91,.85,.85);
 box(body,iron,0,-.74,.06,1.48,.39,1.37,.16);
 box(body,dark,0,-.73,-.6,1.2,.18,.14);
 for(let j=0;j<3;j++)box(body,c,0,-.68+j*.105,-.713,1.05-j*.1,.045,.055,.01);
 // Cross sections of the swept, tapered iron-beast helmet, from snout to spine.
 const hull=(profiles,mat)=>{
  const vertices=[],indices=[],rings=24;
  for(let i=0;i<profiles.length;i++){
   const [z,y,w,h]=profiles[i];
   for(let j=0;j<rings;j++){
    let q=2*pi*j/rings;
    vertices.push(w*cos(q),y+h*sin(q),z);
    if(!i)continue;
    const k=i*rings+j,l=i*rings+(j+1)%rings;
    indices.push(k-rings,l-rings,k,l-rings,l,k)
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();
  shape(body,g,mat,0,0,0)
 };
 hull([[-1.82,-.131,.009,.009],[-1.74,-.116,.241,.106],[-1.52,-.057,.424,.235],[-1.24,.041,.632,.358],[-.77,.114,.851,.534],[-.264,.193,.924,.657],[.334,.144,.85,.615],[.697,.117,.649,.49],[.868,.097,.01,.01]],c);
 hull([[-1.653,-.275,.008,.01],[-1.38,-.317,.337,.071],[-.644,-.193,.783,.375],[.39,-.223,.755,.329]],iron);
 for(const s of both){
  const visor=joint(body,0,0,0);
  // Keep the movable eye lenses recessed in a machined bezel.
  ball(visor,dark,s*.453,.144,-1.294,.296,.099,.119,-.17,-s*.598,s*.425);
  ball(visor,0xff2450,s*.463,.141,-1.319,.247,.069,.117,-.17,-s*.598,s*.47);
  rod(visor,iron,[s*.239,.088,-1.539],[s*.697,.365,-.921],.033,.055);
  rod(visor,c,[s*.243,.115,-1.52],[s*.724,.393,-.91],.031,.091);
  rod(body,dark,[s*.241,-.241,-1.622],[s*.804,-.071,-.755],.019);
  rod(body,ed,[s*.32,-.254,-1.534],[s*.762,-.132,-.827],.024);
  for(let j=0;j<4;j++){
   const a=j*.09;
   rod(body,iron,[s*(.671+a*.47),.295+a*.36,-1.002+a],[s*(.694+a*.477),.312+a*.36,-1.009+a],.026,.03,7)
  }
  ball(body,c,s*.79,-.58,.08,.323,.319,.42);
  rod(body,iron,[s*.42,.95,.21],[s*2.41,.95,.21],.14);
  box(body,c,s*1.32,.98,.19,2.24,.4,.48,.1);
  box(body,iron,s*.93,.95,-.04,.84,.69,.85,.12);
  for(let i=0;i<3;i++){
   box(body,iron,s*(1.585+i*.16),.994,-.059,.043,.268,.037,.006,0,0,-s*.18)
  }
  // Folded upper carapace with a row of dark insets.
  box(body,iron,s*1.09,1.3,.149,1.49,.204,1.269,.102,0,0,-s*.493);
  box(body,c,s*1.151,1.477,.183,1.584,.376,1.373,.184,0,0,-s*.478);
  box(body,ed,s*1.136,1.441,-.486,1.357,.082,.071,.03,0,0,-s*.478);
  rod(body,dark,[s*.635,1.969,-.21],[s*1.634,1.451,-.21],.014);
  for(let j of both)rod(body,iron,[s*(1.129+.462*j),1.48-.242*j,-.52],[s*(1.129+.462*j),1.48-.242*j,-.544],.045,.042,8);
  rod(body,dark,[s*.89,.91,-.27],[s*.89,.91,-.58],.27);
  rod(body,c,[s*.89,.91,-.46],[s*.89,.91,-.61],.206);
  for(let j=0;j<6;j++){
   const x=s*.89+sin(j*pi/3)*.126,y=.91+cos(j*pi/3)*.126;
   rod(body,dark,[x,y,-.56],[x,y,-.66],.055,.054,7)
  }
  rod(body,c,[s*2.41,1,.21],[s*2.04,-.81,.15],.217,.083);
  rod(body,ed,[s*2.27,.82,.23],[s*1.88,-.67,.23],.072,.045);
  box(body,c,s*2.25,.19,.2,.28,1.77,.46,.065,0,0,-s*.19);
  rod(body,iron,[s*.97,.689,.31],[s*1.82,-.56,.21],.108,.035);
  box(body,iron,s*2.258,.195,-.051,.142,1.47,.042,.02,0,0,-s*.188);
  rod(body,c,[s*1.811,-.557,.212],[s*2.022,-.7,.221],.068,.064);
  rod(body,iron,[s*2.31,.941,-.092],[s*2.31,.941,-.143],.098,.096,7);
  const a=joint(body,s*.88,-.01,.36);parts.push(a);
  rod(a,iron,[0,0,0],[s*.49,-1.06,.13],.1,.102);
  ball(a,dark,s*.49,-1.03,.13,.21,.204,.21);
  rod(a,c,[s*.09,-.274,.066],[s*.387,-.873,.113],.131,.156);
  rod(a,iron,[s*.39,-.897,.138],[s*.661,-.972,.16],.131,.138);
  rod(a,c,[s*.48,-1.07,.11],[s*.97,-1.61,-.61],.15,.208);
  rod(a,ed,[s*.83,-1.44,-.386],[s*.89,-1.5,-.46],.236);
  for(let j=0;j<3;j++){
   const u=cos(j*2*pi/3),v=sin(j*2*pi/3);
   const mid=[s*1.086+.287*u,-1.75+.252*v,-.796-.117*v];
   rod(a,iron,[s*.97,-1.61,-.61],mid,.129,.107);
   rod(a,ed,mid,[s*1.17+.208*u,-1.957+.18*v,-1.165],.127,.012);
  }
  const l=joint(root,.56*s,1.798,.1);parts.push(l);
  rod(l,dark,[0,0,0],[0,-.728,-.29],.167);
  box(l,c,0,-.462,-.142,.72,.957,.735,.107,.34);
  box(l,ed,0,-.483,-.495,.485,.72,.328,.09,.34);
  for(let j=0;j<3;j++)box(l,iron,0,-.34-j*.116,-.66-j*.04,.368,.064,.053,0,.34);
  ball(l,iron,0,-1.105,-.023,.33,.324,.37);
  rod(l,dark,[0,-.75,-.22],[0,-1.49,.02],.21);
  box(l,c,0,-1.433,-.189,.94,.368,1.332,.149);
  for(let j of both){
   box(l,c,j*.223,-1.539,-.575,.417,.419,.98,.15,-.124);
   rod(l,ed,[j*.22,-1.498,-.721],[j*.222,-1.745,-1.32],.212,.022)
  }
 }
 const paint=bake(root,.837);paint.roughness=.235;
 return {root,parts,paint,motion([b,la,ll,ra,rl],p){
  const step=sin(p.phase)*p.run,hit=sin(p.attack*pi),special=sin(p.skill*pi);
  b.position.y=2.591+sin(p.time*3.1)*.032+Math.abs(step)*.139-special*.13;
  b.rotation.set(-.13*p.run-.28*hit+.19*p.hurt,.094*step+pi*2*p.skill+(p.combo%2?1:-1)*.47*hit,0);
  for(const s of both){
   const a=s<0?la:ra,l=s<0?ll:rl;
   a.rotation.x=-s*step*.546+hit*(p.combo===2||((p.combo%2)*2-1)===s?1.18:.345)+p.aim*.96;
   a.rotation.z=s*(special*.93+p.block*.466+sin(p.time*2)*.044);
   l.rotation.x=step*s*.57+.36*p.air;
   l.position.y=1.798+Math.max(0,s*cos(p.phase))*p.run*.29;
  }
 }}
 })
}

