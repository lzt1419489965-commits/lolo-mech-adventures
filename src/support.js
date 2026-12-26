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
function wheel(p,x,y,z,r){
 const s=Math.sign(x);
 rod(p,0x15161c,[x-s*.168,y,z],[x+s*.168,y,z],r,r,20);
 rod(p,iron,[x,y,z],[x+s*.183,y,z],r*.65,r*.65,16);
 rod(p,trim,[x+s*.18,y,z],[x+s*.214,y,z],r*.327,r*.33);
 for(let i=0;i<5;i++)box(p,dark,x+s*.187,y+sin(i*1.257)*r*.469,z+cos(i*1.257)*r*.469,.032,.098,.109,0,-i*1.257)
}
function car(p,c,a){
 box(p,dark,0,.481,0,2.51,.34,4.87,.152);
 box(p,c,0,.818,-.07,2.67,.698,5.199,.217);
 box(p,c,0,1.13,-1.736,2.23,.29,1.98,.108,.159);
 box(p,glass,0,1.354,.343,2.17,.947,2.782,.421);
 box(p,c,0,1.809,.432,2,.175,1.568,.085);
 box(p,c,0,1.125,2.066,2.27,.282,.935,.092);
 box(p,dark,0,.69,-2.666,1.325,.32,.092,.034);
 box(p,a,0,1.426,2.322,2.89,.133,.52,.043);
 for(const s of both){
  box(p,a,s*.46,1.294,-1.7,.18,.03,1.739,.01,.159);
  box(p,c,s*.821,1.226,2.288,.103,.44,.274,.02);
  box(p,0x69eaff,s*.968,.916,-2.629,.576,.168,.106,.04,0,-s*.162);
  box(p,0xff2450,s*.815,.847,2.51,.794,.201,.077,.035);
  box(p,a,s*1.326,.716,0,.15,.192,2.432,.036);
  box(p,c,s*1.182,1.38,-.543,.492,.18,.266,.074);
  for(const j of both)wheel(p,s*1.312,.52,j*1.687,.519);
 }
}
function animal(p,c,a,tiger,parts){
 ball(p,c,0,1.592,0,1,.787,1.748);
 ball(p,a,0,1.746,-1.133,1.084,.855,.759);
 box(p,c,0,1.628,-1.931,1.198,1,1.023,.23);
 box(p,dark,0,1.38,-2.396,1,.52,.452,.125);
 for(const s of both){
  box(p,0xff2450,s*.272,1.817,-2.428,.316,.125,.11,.033,0,0,s*.26);
  box(p,a,s*.474,2.059,-1.843,.282,.427,.394,.079,0,0,-s*.3);
  if(tiger)rod(p,trim,[s*.342,1.516,-2.618],[s*.342,.977,-2.688],.115,.006);
  if(tiger){
   for(let j=0;j<4;j++) box(p,dark,s*.951,1.757,.872-j*.455,.106,.691,.106,.031,-.3);
   box(p,c,s*.278,1.955,-2.393,.457,.096,.191,.039,0,0,s*.263);
   box(p,a,s*.289,1.42,-2.607,.512,.237,.14,.08);
  }else{
   ball(p,c,s*.784,1.747,-1.163,.521,.622,.487);
   box(p,c,s*.31,1.951,-2.384,.601,.176,.214,.057,0,0,s*.186);
   rod(p,scarlet,[s*.593,1.638,-1.921],[s*.792,1.638,-1.921],.193);
  }
  for(const j of both){
   const x=s*(j<0&&!tiger?1.084:.769),z=1.091*j,w=j<0&&!tiger?.617:.38;
   const limb=joint(p,x,1.494,z);parts.push(limb);
   ball(limb,c,0,0,0,w,w*1.46,w*1.24);
   rod(limb,iron,[0,-.032,0],[0,-1.068,.246],w*.711);
   box(limb,a,0,-.815,.144,w*1.539,.787,w*1.634,.142,.234);
   box(limb,c,0,-1.234,-.074,w*1.763,.492,w*2.17,.118);
   for(let k=-1;k<=1;k++)rod(limb,trim,[k*w*.428,-1.273,-w*.955],[k*w*.47,-1.387,-w*1.47],.12,.024)
  }
 }
 if(tiger){
  rod(p,c,[0,1.594,1.221],[0,2.148,2.997],.145,.106);
  rod(p,a,[0,2.148,2.997],[0,2.799,3.402],.127,.098)
 }
}

const pearl=0xe6edf1,ice=0x69eaff,scarlet=0xb6152a,redLed=0xff2450;
function platePair(g,c,x,y,z,shape,d){
 for(const s of both)fin(g,c,s*x,y,z,shape.map(([u,v])=>[u*s,v]),d);
}
function mark(g,x,y,z,c,scale=1){
 platePair(g,c,x,y,z,[[0,.037],[.162,.105],[.124,.016],[.034,-.022],[.106,-.012],[.03,-.119],[0,-.148]].map(([a,b])=>[a*scale,b*scale]),.026);
}
function badge(g){
 // Build the lettering directly into the front plate, including the two dashes.
 const rows=['111011101000101110111','101010101000101000100','111010101000101000111','100010101000101000100','100011101110101110111'];
 for(let y=0;y<5;y++)for(let i=0;i<21;i++)if(rows[y][i]==='1')
  box(g,dark,(10-i)*.034,1.117-y*.033,-.841,.035,.033,.019,0);
 for(const s of both)box(g,dark,s*.433,1.044,-.841,.071,.035,.018,0);
}
function rotor(g,x,y,z,r,c){
 rod(g,iron,[x,y,z+.042],[x,y,z-.043],r);
 rod(g,c,[x,y,z-.034],[x,y,z-.08],r*.82);
 for(let i=-1;i<2;i++)box(g,iron,x,y+i*r*.34,z-.089,r*(i===0?1.28:1.136),r*.129,.029,0);
}

// The mine guards share the warrior rig's shoulder, hip and knee pivots.
// Their folded shoulder blades stay on the upper arms during a strike.
export function leopard(id) {
  return cached(id, () => {
    const commander = id === 10;
    const shell = commander ? 0x9932db : 0x585a64;
    const plate = commander ? 0x531280 : 0x242631;
    const blade = commander ? 0x3c0b69 : 0x181a22;
    const ridge = commander ? 0xbb5ef7 : 0x83858e;
    const mask = commander ? 0x280d55 : 0x4e515a;
    const accent = commander ? 0x179186 : 0x80334b;
    const root = new T.Group();
    const body = joint(root, 0, 2.18);
    const head = joint(body, 0, 1.96, -.105);
    const tail = joint(body, 0, -.05, .31);
    const parts = [body, head, tail];
    let rightArm;

    rod(body, blade, [0,-.17,0], [0,.58,0], .46, .37);
    ball(body, plate, 0,-.07,0, .56,.38,.48);
    ball(body, shell, 0,1.01,0, .96,.765,.625);
    const chest = [[-.46,.7],[.46,.7],[.48,.18],[.44,-.53],[0,-.69],[-.44,-.53],[-.48,.18]];
    fin(body, shell, 0,.99,0, chest,1.18);
    fin(body, plate, 0,1,-.6, chest.map(([x,y]) => [x*.9,y*.93]), .09);
    mark(body, 0,.96,-.689, 0xdb2737,1.26);
    for (let i=0; i<2; i++) {
      platePair(body, plate, 0,.99-i*.082,-.725, [[0,0],[.111,.05],[0,-.015]], .009);
    }
    fin(body, plate, 0,1,.596, chest.map(([x,y]) => [x*.73,y*.91]), .06);
    fin(body, 0x28a3aa, 0,1,.64, [[0,.19],[.056,0],[0,-.095],[-.056,0]], .016);

    rod(head, blade, [0,-.4,0], [0,-.14,0], .206);
    box(head, mask, 0,.026,0, .613,.56,.53,.126);
    ball(head, mask, 0,.154,-.022, .331,.219,.288);
    box(head, mask, 0,-.136,-.267, .498,.251,.246,.079);
    box(head, blade, 0,-.145,-.395, .307,.035,.039,.009);
    box(head, blade, 0,-.064,-.359, .218,.113,.135,.037);
    for (const s of both) {
      const points = shape => shape.map(([x,y]) => [s*x,y]);
      rod(head, plate, [s*.26,.006,.03], [s*.352,.006,.03], .11);
      box(head, plate, s*.103,.311,-.072, .044,.081,.36,.01,-.24);
      fin(head, blade, 0,0,-.279, points([[.014,.061],[.296,.158],[.286,-.05],[.018,-.046]]), .091);
      fin(head, redLed, 0,0,-.335, points([[.044,.037],[.245,.111],[.258,-.01],[.048,-.014]]), .018);
      rod(head, mask, [s*.214,-.045,-.283], [s*.259,-.253,-.255], .058,.041);

      ball(body, shell, s*.577,1.025,0, .39,.725,.591);
      for (let i=0; i<2; i++) {
        box(body, plate, s*.595,1.19+i*.056,-.551+i*.011, .219,.023,.047,0,0,-s*.082);
      }
      box(body, accent, s*.567,1.235,.565, .217,.383,.067,.026,-.24);
      const arm = joint(body,s*.962,1.22,0);
      const leg = joint(root,s*.532,2.18,0);
      const shin = joint(leg,0,-.92,0);
      if (s > 0) rightArm = arm;
      parts.push(arm,leg,shin);
      ball(arm, blade, 0,0,0, .236,.246,.24);
      for (let layer=0; layer<2; layer++) {
        const x = layer*.07, y = layer*.035;
        fin(arm, layer ? plate : blade, 0,0,-.118+.224*layer,
          points([[.02,-.08],[.119,.179],[.534+x,.437+y],[.968+x,.421+y],[.595+x,.084],[.19,-.082]]), .184);
      }
      rod(arm, shell, [0,0,0], [s*.084,-.748,.086], .153,.198);
      rod(arm, plate, [s*.042,-.656,.036], [s*.081,-.79,.006], .213);
      rod(arm, shell, [s*.081,-.748,0], [s*.046,-1.342,-.293], .192,.292);
      rod(arm, ridge, [s*.047,-1.271,-.258], [s*.046,-1.303,-.274], .289,.294);
      fin(arm, blade, 0,-1.245,0,
        points([[.125,-.05],[.211,.218],[.682,.462],[.941,.421],[.469,-.13],[.171,-.178]]), .316);
      rod(arm, plate, [s*.046,-1.322,-.283], [s*.046,-1.443,-.345], .27);
      box(arm, shell, 0,-1.57,-.364, .437,.44,.47,.075,.18);
      for (let j=-1; j<=1; j++) {
        box(arm, plate, j*.129,-1.592,-.586, .121,.242,.178,.033);
        box(arm, mask, j*.129,-1.746,-.532, .121,.123,.239,.032,.181);
      }
      box(arm, shell, -s*.222,-1.541,-.531, .139,.237,.192,.034,0,0,s*.37);
      ball(leg, plate, 0,-.038,0, .286,.29,.32);
      ball(leg, shell, 0,-.473,-.042, .348,.57,.375,-.034,0,s*.18);
      rod(shin, plate, [-.265,0,0], [.265,0,0], .232);
      rod(shin, shell, [0,.004,0], [0,-.851,0], .244,.398,12);
      box(shin, plate, 0,-.54,-.304, .338,.319,.104,.031,-.174);
      box(shin, accent, 0,-.54,-.356, .267,.245,.051,.018,-.174);
      box(shin, plate, 0,-1.052,-.207, .801,.409,1.181,.123);
      box(shin, plate, 0,-.88,-.469, .717,.344,.649,.092,-.33);
      for (let j=-1; j<=1; j++) {
        box(shin, blade, j*.249,-1.116,-.743, .213,.23,.309,.075);
        rod(shin, mask, [j*.249,-1.119,-.812], [j*.262,-1.232,-1.028], .088,.019,6);
      }
    }
    const links = [[0,0,.025],[0,-.225,.34],[0,-.455,.623],[0,-.585,.958],
      [0,-.578,1.316],[0,-.497,1.645],[0,-.32,1.953],[0,-.063,2.168]];
    for (let i=1; i<links.length; i++) {
      rod(tail, i%2 ? plate : shell, links[i-1], links[i], .108,.1,8);
    }
    if (commander) {
      const sword = joint(rightArm,0,-1.583,-.445);
      parts.push(sword);
      rod(sword, dark, [.38,0,0], [-.556,0,0], .099);
      rod(sword, iron, [-.343,-.29,0], [-.343,.28,0], .071);
      fin(sword, 0x617689, 0,0,0, [[-.382,.106],[-1.141,.167],[-1.31,.261],[-1.441,.452],
        [-1.931,.191],[-2.614,-.049],[-2.34,-.177],[-.382,-.224]],.084);
      fin(sword, 0xdceefa, 0,0,0, [[-.409,-.183],[-2.549,-.055],[-2.398,-.19],[-.409,-.245]],.1);
      for (const x of [-.689,-1.013,-1.523]) {
        rod(sword, iron, [x,.081,-.082], [x,.081,.082], .068,.068,6);
      }
    }
    const paint = bake(root,.56);
    return {root, paint, parts, motion([torso,helmet,whip,la,ll,lk,ra,rl,rk,sword],p) {
      const step = sin(p.phase)*p.run;
      const strike = sin(pi*p.attack);
      const side = commander || p.combo%2 === 0 ? 1 : -1;
      torso.position.y = 2.18 + .066*Math.abs(step) + .025*sin(p.time*2.6) - .084*p.run;
      torso.rotation.set(-.19*p.run - .23*strike + .31*p.hurt, .12*step - .62*side*strike, -.04*step,'YXZ');
      helmet.rotation.set(.086*p.run - .15*p.hurt, -.075*step + .23*side*strike, 0);
      whip.rotation.set(.073*sin(p.time*3) - .069*p.run, .25*sin(p.time*2.1) - .19*step, 0);
      if (sword) sword.rotation.set(.176*(1-strike),-.43 + .7*strike - .51*p.run,-.52 + 1.58*strike,'YXZ');
      for (const s of both) {
        const arm = s < 0 ? la : ra;
        const leg = s < 0 ? ll : rl;
        const knee = s < 0 ? lk : rk;
        const lift = Math.max(0,s*cos(p.phase))*p.run;
        const reach = s === side || p.combo === 2 ? strike : 0;
        const swing = sword && s > 0 ? .4*p.run - .14*step : -.52*s*step;
        const liftArm = .084 + swing*(1-Math.max(reach,p.aim)) + 1.32*reach + 1.06*p.aim;
        arm.rotation.set(liftArm, 0, s*(.26 + .036*cos(p.time*2.6) - .22*reach));
        leg.rotation.set(.537*s*step + .295*lift, 0, s*.083);
        leg.position.y = 2.18 + .22*lift - .119*Math.abs(step);
        knee.rotation.x = -.71*lift;
      }
    }};
  });
}

export function warrior(id){
 return cached(id,()=>{
 const root=new T.Group(),bot=joint(root),body=joint(bot,0,2.4),vehicle=joint(root),parts=[bot,body,vehicle];
 const police=id===3,tiger=id===4,ape=id===5,carbot=id<4;
 const c=({0:0xde2c1e,3:0x123480,4:0x95522b,5:0x162764})[id],a=({0:0xffaf2b,3:0xdce9fc,4:0x631c9f,5:0xd9a73b})[id],b=ape?scarlet:tiger?0x163f71:trim;
 const hip=tiger?2.14:2.39, shoulder=ape?1.137:tiger?.986:1.052;
 const paws=[];
 if(id===0)car(vehicle,c,a);else if(!police)animal(vehicle,c,a,tiger,paws);
 const head=joint(body,0,tiger?1.514:1.848,-.088);parts.push(head);
 rod(head,iron,[0,-.451,0],[0,.071,0],.227);
 box(head,dark,0,-.044,-.005,.535,.441,.511,.089);
 ball(head,c,0,.071,.018,.322,.287,.331);
 box(head,ape?a:tiger?iron:b,0,-.11,-.268,.351,.208,.112,.043);
 for(const s of both){
  box(head,ape?redLed:tiger?redLed:ice,s*.102,.009,-.333,.176,.051,.04,.007,0,0,s*.201);
  box(head,c,s*.157,.075,-.297,.274,.063,.084,.012,0,0,s*.192);
  box(head,c,s*.233,-.093,-.176,.068,.237,.211,.015,0,0,s*.12);
  rod(head,iron,[s*.249,0,.02],[s*.339,0,.02],.143);
  rod(head,ape?b:c,[s*.331,0,.02],[s*.364,0,.02],.104);
  if(!id)fin(head,a,0,.052,0,[[s*.22,.016],[s*.391,.235],[s*.317,.166],[s*.531,.411],[s*.251,.334]],.081);
 }
 if(ape){
  box(head,b,0,.183,-.031,.527,.14,.535,.062);
  box(head,b,0,.223,-.145,.304,.159,.413,.047);
  box(head,c,0,.091,-.227,.542,.078,.201,.027);
  box(head,a,0,-.154,-.301,.286,.124,.138,.036);
 }else if(tiger){
  for(let i=-1;i<=1;i++)box(head,dark,.08*i,.339,.01,.041,.263,.227,.018);
  platePair(head,c,0,0,-.281,[[0,.021],[.23,.067],[.208,.163],[0,.182]],.075);
  for(let i=0;i<3;i++)box(head,dark,0,-.055-i*.051,-.335,.215-i*.028,.017,.024,0);
 }else{
  box(head,c,0,.186,-.073,.131,.293,.53,.041,-.118);
  box(head,a,0,.121,-.342,.057,.086,.029,.011);
  if(!id)for(let i=-1;i<=1;i++)box(head,iron,.079*i,-.129,-.332,.034,.094,.028,.003);
  else box(head,iron,0,-.134,-.327,.118,.018,.026);
 }
 if(carbot){
  // Upper grille, shoulder fenders, roof struts and folded doors.
  box(body,dark,0,.271,0,1.197,.827,.815,.12);
  fin(body,c,0,.778,0,[[-1.004,.543],[1.004,.543],[.891,-.119],[.563,-.421],[-.563,-.421],[-.891,-.119]],1.195);
  box(body,c,0,.814,-.484,1.741,.83,.423,.159);
  box(body,police?pearl:glass,0,1.052,-.676,1.032,.412,.308,.039);
  if(police)badge(body);
  else{
   platePair(body,scarlet,0,.754,-.723,[[.061,.079],[.683,.198],[.936,.363],[.827,.022],[.166,-.24]],.065);
   platePair(body,a,0,.753,-.764,[[.112,.047],[.708,.159],[.778,.262],[.682,.021],[.189,-.144]],.012);
   for(const s of both)box(body,ice,s*.31,1.107,-.837,.282,.056,.03,.015,0,0,s*.193);
  }
  mark(body,0,.631,-.724,police?trim:pearl,.816);
  for(let i=0;i<3;i++)box(body,iron,0,.137+i*.099,-.474,.473+i*.094,.059,.232,.021);
  box(body,police?c:dark,0,-.138,0,1.152,.448,.777,.134);
  box(body,police?trim:a,0,-.133,-.391,.311,.508,.105,.029);
  box(body,c,0,.008,-.474,.159,.156,.069,.019);
  box(body,c,0,.79,.658,1.37,1.34,.433,.114);
  box(body,glass,0,.884,.866,1.117,.671,.177,.085);
  for(let i=0;i<4;i++)box(body,iron,0,.655+i*.117,.961,.85,.056,.064,.011);
  for(const s of both){
   box(body,iron,s*.438,1.48,.497,.351,.385,.487,.06);
   rod(body,trim,[s*.489,1.311,.476],[s*.489,1.985,.476],.163);
   rod(body,iron,[s*.489,1.979,.56],[s*.489,1.98,-.075],.169);
   rod(body,trim,[s*.489,1.98,.118],[s*.489,1.98,-.055],.194);
   rod(body,dark,[s*.489,1.98,-.062],[s*.489,1.98,-.097],.124);
   if(police) {
    fin(body,dark,0,1.352,.533,[[s*.504,.411],[s*1.168,.411],[s*1.615,-.229],[s*1.532,-.354],[s*1.025,.074],[s*.496,.041]],.464);
    box(body,glass,s*1.019,1.261,.619,.273,.409,.374,.035);
   }else{
    fin(body,c,0,1.16,.601,[[s*.673,.147],[s*.822,.723],[s*1.427,.991],[s*1.252,.595],[s*1.052,-.047]],.313);
    fin(body,a,0,1.16,.418,[[s*.756,.193],[s*.942,.673],[s*1.295,.865],[s*.944,.255]],.047);
   }
   wheel(body,s*.846,1.129,.491,.415);
   box(body,police?a:scarlet,s*.542,.182,.245,.231,.775,.56,.038);
   box(body,police?a:trim,s*.311,-.092,-.35,.246,.257,.116,.032);
   for(let j=-1;j<2;j++)box(body,iron,s*.311,-.096+j*.062,-.415,.135,.028,.054,.004,0,0,s*.204);
  }
  if(!id)box(body,dark,0,.849,1.049,2.275,.173,.271,.047);
 }else if(tiger){
  // Bronze shell around a violet breastplate. Arched shoulders carry paired blade racks.
  ball(body,c,0,.681,.01,.83,.709,.588);
  box(body,a,0,.737,-.375,.701,1.097,.492,.157);
  box(body,0x3c195f,0,.708,-.588,.56,.885,.105,.051);
  box(body,a,0,.733,-.64,.489,.789,.042,.026);
  mark(body,0,.752,-.689,0x971836,1.126);
  ball(body,a,0,-.14,0,.412,.594,.432);
  ball(body,a,0,-.419,0,.472,.368,.475);
  box(body,b,0,.701,.484,.553,.953,.237,.077);
  for(let i=0;i<5;i++)box(body,dark,0,.401+.143*i,.599,.441,.078,.08,.012);
  rod(body,c,[0,-.494,.291],[0,-1.426,1.016],.102,.063);
  for(let i=0;i<4;i++)rod(body,dark,[0,-.647-.21*i,.406+.163*i],[0,-.703-.21*i,.452+.163*i],.102);
  for(const s of both){
   ball(body,c,s*.509,.721,-.118,.329,.648,.518,-.066,0,-s*.145);
   ball(body,b,s*1.07,1.219,.127,.299,.78,.478,.043,0,-s*.6);
   ball(body,0x22518c,s*1.21,1.227,.072,.239,.687,.551,.061,0,-s*.737);
   fin(body,b,0,1.145,.009,[[s*.851,.486],[s*1.28,.722],[s*1.624,.058],[s*1.318,.203],[s*.896,-.524]],.244);
   for(let j=0;j<3;j++){
    const d=j*.235,z=-.143+j*.206;
    rod(body,c,[s*1.332,1.393-d*.258,z],[s*(2.217+d*.36),2.132-d*.32,z],.092,.107,7);
    fin(body,c,0,0,z,[[s*(2.187+d*.36),2.179-d*.326],[s*(2.488+d*.57),1.33-d],[s*(2.348+d*.32),1.351-d],[s*(2.691+d*.485),1.248-d],[s*(2.211+d*.317),1.276-d]],.076);
    rod(body,0xd0894e,[s*(2.204+d*.36),2.116-d*.32,z-.048],[s*(2.251+d*.36),1.327-d,z-.048],.041,.017);
   }
  }
 }else{
  ball(body,c,0,.967,.044,.907,.816,.641);
  box(body,c,0,.923,-.35,1.437,1.131,.743,.244);
  box(body,pearl,0,1.413,-.503,.652,.279,.372,.057);
  box(body,c,0,1.461,-.698,.472,.063,.056,.009);
  box(body,c,0,-.033,0,1.343,.693,1.073,.223);
  ball(body,a,0,-.366,0,.441,.245,.341);
  box(body,trim,0,.319,-.121,1.481,.461,1.221,.172);
  box(body,pearl,0,.208,-.476,1.132,.297,.562,.083);
  rotor(body,0,.494,-.729,.159,dark);
  box(body,dark,0,.21,-.768,.461,.117,.043,.034);
  for(let j=-2;j<=2;j++)box(body,iron,.073*j,.211,-.793,.029,.103,.019,0);
  box(body,iron,0,.838,.66,1.557,1.736,.463,.092);
  for(const s of both){
   ball(body,c,s*.559,.956,-.304,.412,.531,.489);
   fin(body,a,0,.911,.103,[[.362*s,.593],[1.306*s,1.163],[1.341*s,.94],[.881*s,.227]],.784);
   fin(body,c,0,.912,.033,[[.342*s,.579],[1.317*s,1.078],[1.174*s,.444],[.627*s,.083]],.851);
   fin(body,pearl,0,.954,-.026,[[.586*s,.436],[1.284*s,.942],[1.157*s,.439],[.758*s,.073]],.871);
   box(body,iron,.606*s,1.462,.35,.422,.495,.76,.051);
   rod(body,trim,[.582*s,1.596,.322],[.582*s,2.011,.322],.167);
   rod(body,iron,[.582*s,1.968,.322],[.582*s,2.094,.322],.121);
   box(body,trim,.443*s,.83,.886,.386,1.428,.211,.076);
   for(let i=0;i<4;i++)box(body,dark,.443*s,.721+i*.135,1.002,.316,.076,.059,.01);
   ball(body,a,.788*s,.148,0,.211,.285,.436);
  }
  mark(body,0,.815,-.782,b,.811);
 }
 for(const s of both){
  const arm=joint(body,s*shoulder,tiger?1.207:1.168,0);parts.push(arm);
  if(tiger){
   rod(arm,c,[0,.081,0],[s*.088,-.656,0],.194);
   ball(arm,a,0,-.48,0,.223,.312,.287);
   rod(arm,c,[0,-.606,.101],[0,-1.044,-.28],.176);
   box(arm,a,0,-.969,-.154,.427,.308,.456,.072,.29);
   for(let i=0;i<3;i++)box(arm,c,0,-.941-i*.099,-.434,.329-i*.02,.076,.239,.017,.081);
   fin(arm,a,0,-.987,-.05,[[s*.042,.003],[s*.651,.748],[s*.568,1.263],[s*.897,.847],[s*.273,-.102]],.292);
   fin(arm,0x9a40d7,0,-.957,-.218,[[s*.297,.143],[s*.74,.742],[s*.663,1.058],[s*.818,.742]],.039);
   for(let j of both)rod(arm,c,[j*.063,-1.091,-.365],[j*.073,-1.721,-.911],.121,.009,7);
  }else if(ape){
   rod(arm,trim,[0,.039,0],[0,-.56,.061],.243,.163);
   rod(arm,iron,[0,-.346,0],[0,-.424,.04],.229);
   rod(arm,a,[0,-.497,0],[0,-1.017,0],.177,.264);
   rod(arm,c,[0,-.842,0],[0,-.967,0],.291);
   rod(arm,b,[0,-.941,0],[0,-1.111,0],.284);
   box(arm,a,0,-1.416,-.081,.713,.838,.814,.178);
   box(arm,dark,0,-1.758,-.177,.553,.749,.849,.093);
   for(let k=0;k<4;k++){
    const z=-.515+k*.217;
    box(arm,a,-s*.172,-1.661,z,.28,.737,.197,.051,0,0,-.212*s);
    box(arm,a,-s*.043,-2.079,z,.558,.278,.199,.054,0,0,s*.388);
    box(arm,a,-s*.155,-2.254,z,.224,.197,.16,.039);
   }
   box(arm,a,-s*.282,-1.481,-.52,.406,.634,.346,.071,0,0,s*.152);
   box(arm,b,s*.36,-1.497,-.059,.207,1.29,.868,.074);
   box(arm,c,s*.508,-1.532,-.077,.187,1.13,.916,.063);
   for(let j=-1;j<=1;j++){
    rod(arm,c,[s*.643,-1.196,.256*j],[s*.643,-2.036,.256*j],.109);
    rod(arm,b,[s*.643,-1.982,.256*j],[s*.643,-2.221,.256*j],.095);
   }
  }else{
   ball(arm,iron,0,0,0,.286,.29,.304);
   box(arm,police?a:c,0,-.366,0,.461,.811,.627,.092);
   box(arm,police?c:iron,0,-.419,-.282,.218,.402,.192,.035);
   box(arm,police?a:c,s*.321,-.337,.261,.221,1.073,.626,.036);
   box(arm,police?c:dark,s*.477,-.31,.272,.126,.979,.551,.031);
   box(arm,police?scarlet:a,s*.472,-.297,-.037,.068,.713,.053,.013);
   rod(arm,iron,[0,-.683,0],[0,-.953,-.086],.182);
   box(arm,c,0,-1.093,-.122,.479,.625,.573,.083,.202);
   box(arm,police?iron:a,0,-1.353,-.177,.484,.089,.568,.031,.202);
   box(arm,police?c:iron,0,-1.546,-.233,.348,.329,.446,.063);
   for(let k=0;k<3;k++)box(arm,dark,s*.06,-1.569,-.441+.113*k,.318,.109,.101,.024);
   if(police){
    rod(arm,c,[0,-1.513,-.274],[0,-2.054,-.79],.133,.025,7);
    for(const k of both)rod(arm,c,[k*.126,-1.556,-.229],[k*.084,-1.957,-.581],.078,.012,6);
   }else if(s===1){
    rod(arm,iron,[0,-1.536,.084],[0,-1.681,-.949],.087);
    rod(arm,a,[-.338,-1.648,-.681],[.338,-1.648,-.681],.083);
    rod(arm,trim,[0,-1.653,-.772],[.156,-1.518,-3.048],.214,.016,4);
    rod(arm,a,[0,-1.762,-.772],[.156,-1.518,-3.048],.073,.014,4);
   }
  }
  const leg=joint(bot,s*(ape?.627:tiger?.531:.456),hip,0),shin=joint(leg,0,tiger?-.868:-.819,0);
  parts.push(leg,shin);
  if(tiger){
   ball(leg,c,0,-.413,0,.251,.591,.357);
   ball(leg,0xbb7342,s*.087,-.339,-.004,.174,.431,.356);
   rod(leg,dark,[0,-.527,0],[0,-.896,0],.163);
   rod(shin,c,[0,0,0],[0,-.646,0],.161,.311);
   box(shin,b,0,-.298,-.246,.309,.29,.135,.03,-.236);
   rod(shin,dark,[0,-.431,0],[0,-.526,0],.306,.339);
   ball(shin,a,0,-.845,-.162,.49,.364,.689);
   rod(shin,c,[0,-.592,0],[0,-.707,0],.371,.436);
   for(let j=-1;j<=1;j++){
    ball(shin,a,j*.271,-1.061,-.521,.183,.204,.466,.16);
    rod(shin,0x963cce,[j*.271,-.978,-.699],[j*.327,-1.242,-1.112],.124,.013);
   }
  }else if(ape){
   ball(leg,a,0,-.232,0,.329,.375,.389);
   rod(leg,c,[0,-.27,0],[0,-.832,0],.317,.26,16);
   box(leg,trim,s*.318,-.293,.16,.271,.681,.423,.074);
   rod(shin,c,[0,0,0],[0,-1.159,.014],.368,.562,16);
   rod(shin,c,[0,-.911,.014],[0,-1.144,.014],.532,.567,16);
   rod(shin,trim,[0,.021,0],[0,-.043,0],.372,.381);
   rotor(shin,0,-.172,-.394,.266,pearl);
   box(shin,b,0,-1.332,-.242,.932,.454,1.336,.122,-.056);
   box(shin,dark,0,-1.498,-.251,.898,.139,1.358,.043);
   box(shin,b,0,-1.311,-.73,.839,.338,.451,.087);
   for(let i of both)box(shin,scarlet,i*.245,-1.296,-.963,.033,.235,.023);
  }else{
   box(leg,police?a:trim,0,-.442,0,.509,.784,.617,.084);
   box(leg,police?pearl:iron,0,-.431,-.317,.363,.556,.086,.034);
   rod(shin,iron,[-.248,0,0],[.248,0,0],.249);
   for(let j=-1;j<=1;j++)box(shin,dark,j*.107,-.008,-.235,.017,.192,.032);
   box(shin,c,0,-.748,0,.739,1.118,.944,.092);
   box(shin,glass,0,-.658,.49,.566,.743,.154,.031);
   box(shin,c,s*.421,-.712,.055,.247,1.16,.971,.066,0,0,-s*.139);
   box(shin,police?0xc95124:a,.291*s,-.679,-.467,.111,.848,.071,.024,0,0,-s*.109);
   box(shin,c,0,-1.243,-.387,.728,.561,1.183,.068,-.344);
   box(shin,c,0,-1.399,-.307,.737,.299,1.378,.056);
   box(shin,dark,0,-1.519,-.305,.749,.099,1.393,.027);
   if(!id)box(shin,a,0,-.56,-.48,.253,.423,.07,.027);
   wheel(shin,s*.473,-.794,.235,.387);
  }
 }
 parts.push(...paws);
 const paint=bake(root,tiger?.664:.548);
 return {root,paint,parts,motion([mech,chassis,alt,head,la,ll,lk,ra,rl,rk,...feet],p){
  const t=police?0:p.morph,u=sin(p.attack*pi),v=sin(p.skill*pi),g=p.run*sin(p.phase);
  const turn=(p.combo%2?1:-1),lift=Math.abs(g);
  mech.visible=t<.56;alt.visible=!mech.visible;
  mech.scale.set(1+t*.25,1-t*1.051,1+t*.28);
  alt.scale.set(.875+.125*t,.546+.454*t,1);
  alt.position.y=(tiger||ape)?.111*lift:.016*p.run*sin(p.time*27);
  alt.rotation.set((ape?-.369:tiger?-.193:-.047)*u-.074*v,0,-.069*p.bank);
  for(let k=0;k<feet.length;k++){
   const foot=feet[k],side=k===0||k===3?1:-1;
   foot.rotation.x=.462*side*g+.337*p.air-(k%2===0?.794:0)*u;
   foot.position.y=1.494+.253*p.run*Math.max(0,side*cos(p.phase))-.126*lift;
  }
  chassis.rotation.set(-.147*p.run-u*.184+.34*p.hurt-.075*p.block-(ape?.459*v:0),.121*g+turn*u*.514+(ape?0:p.skill*2*pi),-.041*g,'YXZ');
  chassis.position.y=2.4+.074*lift+.028*sin(p.time*2.537)-.11*p.run-.119*p.block-.226*v*(ape?1:0);
  head.rotation.set(.073*p.run+.028*sin(p.time*1.938)-.113*p.hurt,-.057*g-.18*u*turn,0);
  for(const s of both){
   let arm=s<0?la:ra,leg=s<0?ll:rl,knee=s<0?lk:rk;
   const active=(s===1?0:1)===p.combo||p.combo===2;
   const forward=active?u:0,legLift=Math.max(0,s*cos(p.phase))*p.run;
   arm.rotation.z=s*((ape?.488:tiger?.226:police?.579:.377)+v*(ape?.083:1.021)+.588*t+.035*cos(p.time*2.537)-forward*.244-.218*p.block);
   arm.rotation.x=-s*g*.538+u*(active?1.483:.295)+p.block*1.228+p.aim*1.217+v*(ape?1.316:.643)+.059;
   leg.rotation.x=s*g*.53+.46*p.air+.664*t+.288*legLift+.288*p.block;
   leg.position.y=hip+.205*legLift-.127*lift-.087*p.block;
   knee.rotation.x=-.662*legLift-.259*p.block-.416*p.air-.499*t;
  }
 }};
 })
}
