import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Bake the gold plates per joint. The body, neck and two pairs of wing
// joints are animated independently, with one geometry set for all four dragons.
const gold=0xffb323, shade=0xb94d09, rim=0xffe98a, red=0xff4a03;
const sides=[-1,1];
let template;

function buildDragon() {
  const root=new T.Group();
  function joint(parent,name,x,y,z) {
    const group=new T.Group();
    group.name=name;
    group.position.set(x,y,z);
    parent.add(group);
    return group;
  }
  const body=joint(root,'body',0,1.7,0);
  const head=joint(body,'head',0,1.28,-1.01);
  const tail=joint(body,'tail',0,-.23,.7);
  const plate=new T.MeshStandardMaterial({
    vertexColors:true,metalness:.42,roughness:.36,emissive:0x461500,side:T.DoubleSide
  });
  const light=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const parts=new Map();
  function add(parent,geo,color,lit=false) {
    if (!parts.has(parent)) parts.set(parent,[[],[]]);
    const mesh=geo.index ? geo.toNonIndexed() : geo;
    mesh.deleteAttribute('uv');
    if (!mesh.attributes.normal) mesh.computeVertexNormals();
    const tint=new T.Color(color);
    const rgb=new Float32Array(mesh.attributes.position.count*3);
    for(let i=0;i<rgb.length;i+=3) tint.toArray(rgb,i);
    mesh.setAttribute('color',new T.BufferAttribute(rgb,3));
    parts.get(parent)[Number(lit)].push(mesh);
  }
  function scale(parent,color,x,y,z,w,h,d,lit=false) {
    add(parent,new T.IcosahedronGeometry(1,1).scale(w,h,d).translate(x,y,z),color,lit);
  }
  function spike(parent,color,a,b,r,t=.018,lit=false) {
    const lo=new T.Vector3(...a), hi=new T.Vector3(...b);
    const mid=lo.clone().lerp(hi,.5);
    const pipe=new T.CylinderGeometry(t,r,lo.distanceTo(hi),7);
    const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),hi.sub(lo).normalize());
    add(parent,pipe.applyQuaternion(rotation).translate(mid.x,mid.y,mid.z),color,lit);
  }
  scale(body,gold,0,0,0,.65,.76,1);
  scale(body,shade,0,-.05,.23,.53,.59,.96);
  for(let i=0;i<6;i++) {
    const t=i/5;
    const width=.46-.16*t;
    scale(body,i%2?gold:rim,0,.13+1.02*t,-.46-.48*t,width,.31,width*.86);
    spike(body,red,[0,.25+t,-.19-.48*t],[0,.53+t,.2-.48*t],.18,.012,true);
    scale(tail,gold,0,-.14*i,.32*i,.39-.053*i,.4-.053*i,.48-.04*i);
    spike(tail,shade,[0,.22-.14*i,.32*i],[0,.55-.14*i,.32*i+.21],.12);
  }
  spike(tail,rim,[0,-.72,1.66],[0,-.88,2.54],.17,.01,true);
  scale(head,gold,0,0,0,.46,.41,.54);
  scale(head,shade,0,-.15,-.49,.36,.16,.46);
  scale(head,gold,0,-.03,-.52,.355,.17,.47);
  scale(head,0xffd854,0,-.24,-.63,.3,.05,.33,true);
  for(const s of sides) {
    spike(head,rim,[s*.22,.21,.06],[s*.49,.75,.55],.14);
    spike(head,red,[s*.21,-.1,.02],[s*.79,-.14,.37],.245,.03,true);
    spike(head,shade,[s*.04,.22,-.45],[s*.42,.21,-.28],.096,.13);
    scale(head,0xfffaab,s*.247,.125,-.426,.095,.054,.061,true);
    for(let i=0;i<3;i++) {
      spike(head,rim,[s*.26,-.1,-.36-.17*i],[s*.24,-.29,-.42-.17*i],.055);
    }
    for (const z of [-.39,.45]) {
      const foot=[s*.63,-.91,z-.27];
      spike(body,shade,[s*.42,0,z],[s*.72,-.6,z+.19],.216,.15);
      spike(body,gold,[s*.72,-.6,z+.19],foot,.145,.1);
      for(let claw=-1;claw<=1;claw++)
        spike(body,rim,foot,[s*.63+claw*.13,-1.12,z-.52],.061);
    }
    const wing=joint(body,'arm'+s,s*.4,.34,-.1);
    const hand=joint(wing,'wing'+s,s*1.1,.46,0);
    spike(wing,gold,[0,0,0],[s*1.1,.46,0],.175,.103);
    spike(wing,shade,[0,-.1,.235],[s*1.1,.46,0],.125,.049);
    const tips=[[s*1.75,-.18,-.51],[s*1.55,-.66,.32],[s*1.12,-.79,1.19],[s*.34,-.74,1.64],[-s*.59,-.69,.9]];
    tips.forEach((point,i)=>{
      spike(hand,rim,[0,0,0],point,.078,.012);
      if(i===0)return;
      const a=tips[i-1],mid=point.map((v,k)=>(a[k]+v)*.418);
      const face=new T.BufferGeometry();
      face.setAttribute('position',new T.Float32BufferAttribute(
        [0,0,0,...a,...mid,0,0,0,...mid,...point],3));
      add(hand,face,i%2?0xff5314:0xe83109,true);
    });
  }
  for(const [parent,lists] of parts) {
    lists.forEach((pieces,lit)=>{
      if(!pieces.length)return;
      const mesh=new T.Mesh(mergeGeometries(pieces),lit?light:plate);
      mesh.castShadow=!lit;
      parent.add(mesh);
      for(const geo of pieces)geo.dispose();
    });
  }
  return root;
}

export function createFireDragon() {
  template??=buildDragon();
  const root=template.clone();
  const part=name=>root.getObjectByName(name);
  const body=part('body'), head=part('head'), tail=part('tail');
  const arms=sides.map(s=>part('arm'+s)), wings=sides.map(s=>part('wing'+s));
  const paint=body.children.find(child=>child.material?.isMeshStandardMaterial).material.clone();
  root.traverse(obj=>{if(obj.material?.isMeshStandardMaterial)obj.material=paint;});
  function pose(p) {
    const beat=p.time*5.2;
    body.position.y=1.7+.2*Math.sin(beat-.7);
    body.rotation.x=.09*Math.sin(beat)+p.hurt*.29;
    tail.rotation.y=Math.sin(beat*.56)*.35;
    head.rotation.x=-.08+.08*Math.sin(beat+.3);
    head.rotation.y=Math.sin(beat*.39)*.18;
    for (const [i,s] of sides.entries()) {
      arms[i].rotation.z=s*Math.sin(beat)*.55;
      wings[i].rotation.z=s*(Math.sin(beat-.81)*.52+.02);
    }
    paint.emissive.setRGB(.29+.7*p.hurt,.051+.3*p.hurt,.01);
  }
  return {root,pose};
}
