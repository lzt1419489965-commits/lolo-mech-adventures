import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const PI=Math.PI,H=PI/2,TAU=PI*2,{sin,cos}=Math;
const yellow=0xf9bd45, amber=0xdd933b, orange=0xcd7931, gold=0xffcf65,
  edge=0xffda82, shadow=0x8e401c, seam=0x532c1c, dark=0x252329,
  rubber=0x17161a, steel=0x454955, chrome=0xc8d2d8, blue=0x123b85,
  navy=0x10214c, red=0xe62919, glass=0x2187ad, sides=[-1,1];
const mix=(x,y,t)=>x+(y-x)*t;
function step(low,high,x){x=Math.max(0,Math.min(1,(x-low)/(high-low)));return x*x*(3-2*x)}
function group(parent,x=0,y=0,z=0){
  const g=new T.Group();g.position.set(x,y,z);if(parent)parent.add(g);return g;
}
// Bake each rigid assembly once. Every tread link uses the same instanced geometry.
function rig(){
  const enamel=new T.MeshStandardMaterial({vertexColors:true,roughness:.365,metalness:.47});
  const alloy=new T.MeshStandardMaterial({vertexColors:true,roughness:.22,metalness:.83});
  const belt=new T.MeshStandardMaterial({vertexColors:true,roughness:.46,metalness:.44});
  const eye=new T.MeshStandardMaterial({vertexColors:true,emissive:0x00dfff,emissiveIntensity:2.5});
  const parts=new Map();
  function add(g,geom,col,x=0,y=0,z=0,rx=0,ry=0,rz=0,mat=enamel){
    if(geom.index)geom=geom.toNonIndexed();
    geom.deleteAttribute('uv');
    const n=geom.getAttribute('position').count,c=new T.Color(col),v=new Float32Array(n*3);
    for(let j=0;j<v.length;j+=3)c.toArray(v,j);
    geom.setAttribute('color',new T.BufferAttribute(v,3));
    geom.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(x,y,z));
    let set=parts.get(g);if(!set)parts.set(g,set=new Map());
    let arr=set.get(mat);if(!arr)set.set(mat,arr=[]);
    arr.push(geom);
  }
  function box(g,col,x,y,z,w,h,d,r=0,rx=0,ry=0,rz=0,mat){
    add(g,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),col,x,y,z,rx,ry,rz,mat);
  }
  function rod(g,col,x,y,z,r,h,axis='x',s=16,mat,r2=r){
    add(g,new T.CylinderGeometry(r,r2,h,s),col,x,y,z,axis==='z'?H:0,0,axis==='x'?-H:0,mat);
  }
  // Extrude a silhouette in the z/y plane along the axle, or x/y along z.
  function plate(g,col,coords,x,y,z,d,b=.012,front=false,rz=0,mat){
    const shape=new T.Shape(coords.map(([u,v])=>new T.Vector2(u,v)));
    const geom=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelSegments:1});
    geom.translate(0,0,-d/2);
    if(!front)geom.rotateY(-H);
    add(g,geom,col,x,y,z,0,0,rz,mat);
  }
  function bake(links){
    for(const [g,set] of parts){
      for(const [mat,arr] of set){
        const geo=mergeGeometries(arr,false);
        const mesh=links.has(g)?new T.InstancedMesh(geo,mat,links.get(g)):new T.Mesh(geo,mat);
        mesh.receiveShadow=mesh.castShadow=true;
        g.add(mesh);
        if(links.has(g)){mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false}
      }
    }
    parts.clear();
  }
  return {box,rod,plate,bake,alloy,eye,belt,enamel};
}

export function createDozer(){
  const {box,rod,plate,bake,alloy,eye,belt,enamel}=rig();
  const root=group(),thorax=group(root),pelvis=group(root),spine=group(root);
  const helmet=group(thorax),cab=group(root),linkCounts=new Map();
  const limbs=[];
  root.name='力霸天';
  // Engine block, neck, back-mounted vents and chest crest.
  box(thorax,amber,0,0,0,.76,1.07,2.28,.115);
  box(thorax,shadow,0,.04,.93,.71,1.02,.59,.085);
  box(thorax,yellow,0,.065,.94,.65,1.075,.621,.11);
  box(thorax,seam,0,.1,1.255,.51,.35,.03,.015);
  for(let i=0;i<5;i++)box(thorax,amber,0,.24-i*.067,1.286,.477,.034,.055,0,-.34);
  rod(thorax,shadow,0,-.267,1.258,.116,.036,'z');
  rod(thorax,red,0,-.267,1.285,.076,.031,'z');
  for(const s of sides){
    box(thorax,gold,s*.275,-.02,1.24,.034,.75,.055);
    for(let k=-1;k<=1;k+=2)rod(thorax,steel,.27*s,.33*k,1.275,.033,.025,'z',6);
    box(thorax,blue,s*.288,-.067,-1.19,.098,.706,.24,.035);
  }
  box(thorax,navy,0,-.08,-1.18,.66,.725,.312,.046);
  box(thorax,blue,0,-.11,-1.338,.565,.61,.038,.022);
  box(thorax,yellow,0,.305,-1.11,.57,.154,.36,.028);
  box(thorax,gold,0,-.493,-1.07,.59,.1,.365,.024);
  plate(thorax,navy,[[-.26,.19],[0,.13],[.26,.19],[.2,-.095],[0,-.235],[-.2,-.095]],0,-.071,-1.362,.017,.009,true);
  for(const s of sides){
    plate(thorax,red,[[.007*s,.065],[.25*s,.175],[.178*s,.036],[.036*s,-.028],[.185*s,.013],[.155*s,-.064],[s*.019,-.187]],0,-.074,-1.383,.017,.004,true);
    rod(thorax,gold,s*.2,-.35,-1.37,.021,.025,'z',6);
  }
  rod(helmet,steel,0,-.264,0,.21,.205,'y');
  rod(helmet,gold,0,-.233,0,.25,.11,'y');
  // Helmet, mirrored cheek guards, silver mask and narrow illuminated visor.
  box(helmet,amber,0,.016,0,.55,.55,.52,.085);
  box(helmet,navy,0,.016,-.11,.526,.473,.435,.07);
  plate(helmet,chrome,[[-.187,.088],[.187,.088],[.131,-.122],[.047,-.192],[-.055,-.192],[-.131,-.122]],0,-.057,-.339,.046,.009,true);
  box(helmet,dark,0,-.035,-.377,.33,.062,.038,.009);
  box(helmet,steel,0,-.18,-.373,.124,.021,.036);
  for(const s of sides){
    box(helmet,0x96faff,s*.086,-.032,-.401,.135,.034,.02,0,0,0,s*.19,eye);
    box(helmet,gold,s*.244,-.06,-.164,.074,.306,.321,.028);
    box(helmet,blue,s*.146,.04,-.353,.259,.083,.071,.018,0,0,s*.19);
    rod(helmet,shadow,s*.285,.006,-.017,.118,.066);
    rod(helmet,gold,s*.32,.006,-.017,.081,.027,'x',8);
    box(helmet,steel,s*.135,-.143,-.37,.03,.106,.026,0,0,0,-s*.25);
  }
  for(let i=-2;i<=2;i++){
    box(helmet,i%2?navy:blue,i*.087,.19,-.095,.078,.246-.024*Math.abs(i),.598,.026);
    box(helmet,blue,i*.087,.183,-.385,.07,.155,.059,.013);
  }
  // Pelvis and the curved cab that hinges from the lower back up over the crawler.
  box(pelvis,shadow,0,.048,.003,1.55,.54,.66,.096);
  box(pelvis,yellow,0,.165,-.232,.531,.938,.552,.073);
  box(pelvis,gold,0,-.09,-.535,.496,.439,.239,.045);
  box(pelvis,amber,0,-.116,-.652,.334,.196,.039,.012);
  box(pelvis,amber,0,.406,.142,.46,.43,.441,.038);
  box(pelvis,shadow,0,.106,.407,.56,.355,.418,.046);
  rod(spine,steel,0,.5,0,.211,.96,'y',12,alloy);
  box(spine,yellow,0,.562,0,.492,.424,.513,.032);
  for(const k of sides)box(spine,amber,0,.562+k*.124,.26,.445,.044,.039);
  rod(pelvis,gold,0,.355,-.08,.282,.148,'y',12);
  const cabProfile=[[-.386,.701],[.17,.701],[.396,.543],[.545,.134],[.514,-.476],[.324,-.653],[-.427,-.58],[-.49,.143]];
  plate(cab,yellow,cabProfile,0,0,0,.71,.055);
  for(const s of sides){
    plate(cab,shadow,[[-.384,.57],[.123,.57],[.312,.448],[.383,.11],[.29,-.445],[-.293,-.443]],s*.39,0,0,.04,.008);
    plate(cab,glass,[[-.347,.536],[.099,.536],[.276,.431],[.345,.116],[-.303,.071]],s*.42,0,0,.021,.004);
    plate(cab,glass,[[-.293,.008],[.339,.048],[.264,-.402],[-.233,-.402]],s*.42,0,0,.021,.004);
    box(cab,edge,s*.438,.17,-.347,.02,.645,.03,0,-.08);
    box(cab,gold,s*.426,.052,.017,.052,.043,.745,0,-.067);
    for(const k of [-.45,.48])rod(cab,seam,s*.402,k,-.344,.021,.052,'x',6);
    box(cab,shadow,s*.32,-.1,.552,.034,.41,.027);
    box(cab,gold,s*.325,-.083,.566,.022,.35,.027);
  }
  box(cab,orange,0,-.334,.568,.755,.038,.04);
  box(cab,amber,0,.322,.536,.735,.025,.034,0,.274);
  box(cab,shadow,0,-.096,-.521,.692,.626,.048,.02,-.082);
  box(cab,glass,0,-.096,-.552,.625,.555,.03,.013,-.082);
  box(cab,yellow,0,-.094,-.575,.035,.588,.025,0,-.082);
  box(cab,yellow,0,.174,-.579,.692,.048,.049);
  box(cab,shadow,0,.733,-.086,.517,.051,.431,.023);
  for(let i=0;i<5;i++)box(cab,gold,0,.769,-.244+.078*i,.452,.031,.041);
  const treadRadius=.632,span=1.509,beltLength=2*span+TAU*treadRadius,numLinks=30;
  for(const s of sides){
    const track=group(thorax),shoes=group(track),arm=group(thorax),fore=group(arm,0,-1.03,0);
    const ram=group(fore),bucket=group(ram,0,-1.183,0);
    const thigh=group(pelvis),shin=group(thigh,0,-1.365,0),foot=group(shin,0,-.645,0);
    const wheels=group(track);
    limbs.push({s,track,shoes,arm,fore,ram,bucket,thigh,shin,foot,travel:0});
    linkCounts.set(shoes,numLinks);
    // Crawler chain, steel hinge pins, raised rubber chevrons and stamped drive sprockets.
    box(shoes,rubber,0,0,0,.704,.10,.223,.014,0,0,0,belt);
    for(const t of sides){
      box(shoes,0x222124,t*.155,.066,.027,.34,.054,.094,.008,0,.287*t,0,belt);
      box(shoes,0x292830,t*.248,.061,-.071,.086,.039,.066,0,0,.12*t,0,belt);
      box(shoes,steel,t*.331,.043,-.055,.046,.041,.064,0,0,0,0,belt);
    }
    rod(shoes,0x363332,0,-.043,-.09,.043,.711,'x',6,belt);
    box(track,dark,0,0,0,.602,1.165,span,.048);
    box(track,amber,s*.304,.004,0,.066,.853,1.708,.046);
    box(track,seam,s*.335,0,0,.049,.61,1.343,.041);
    box(track,yellow,s*.365,.01,0,.056,.539,1.181,.04);
    box(track,gold,s*.397,.128,.047,.04,.09,.873);
    for(const a of sides){
      const dz=a*span/2;
      rod(wheels,rubber,0,0,dz,.591,.613,'x',24);
      rod(wheels,shadow,s*.306,0,dz,.531,.027,'x',24);
      rod(wheels,yellow,s*.327,0,dz,.485,.049,'x',24);
      rod(wheels,orange,s*.353,0,dz,.408,.031,'x',24);
      rod(wheels,amber,s*.38,0,dz,.354,.033,'x',24);
      rod(wheels,shadow,s*.401,0,dz,.236,.055,'x',16);
      rod(wheels,gold,s*.419,0,dz,.196,.051,'x',16);
      rod(wheels,amber,s*.454,0,dz,.143,.032,'x',12);
      rod(wheels,shadow,s*.47,0,dz,.06,.04,'x',6);
      for(let i=0;i<8;i++){
        const angle=i*PI/4;
        box(wheels,yellow,s*.394,.29*cos(angle),dz+.29*sin(angle),.046,.136,.08,0,angle);
        rod(wheels,seam,s*.357,.437*cos(angle),dz+.437*sin(angle),.03,.022,'x',6);
      }
    }
    // Shoulder bearing and telescopic boom.
    rod(track,steel,s*.422,0,0,.217,.419,'x',12,alloy);
    rod(arm,steel,0,0,0,.289,.44);
    rod(arm,shadow,s*.222,0,0,.218,.048);
    rod(arm,amber,s*.249,0,0,.165,.033);
    rod(arm,gold,s*.27,0,0,.075,.029,'x',6);
    box(arm,yellow,0,.221,0,.633,.207,.687,.088);
    box(arm,gold,s*.235,.146,0,.198,.152,.638,.065,0,0,-.34*s);
    box(arm,edge,-.024,.322,-.03,.41,.033,.404,.013);
    plate(arm,yellow,[[-.346,.214],[-.233,.357],[.217,.362],[.37,.199],[.253,.037],[-.245,.056]],s*.294,0,0,.093,.029);
    plate(arm,gold,[[-.287,.204],[-.213,.332],[.197,.332],[.327,.196],[.236,.072],[-.227,.086]],s*.363,0,0,.022);
    rod(arm,shadow,0,-.487,-.302,.124,.051,'z');
    rod(arm,red,0,-.487,-.351,.094,.048,'z');
    rod(arm,amber,0,-.557,0,.322,.683,'y',10,undefined,.304);
    rod(arm,yellow,0,-.85,0,.308,.235,'y',24);
    for(let k=0;k<20;k++){
      const a=k*TAU/20;
      box(arm,0x211d19,.308*sin(a),-.84,.308*cos(a),.053,.196,.015,0,0,a,-.48);
    }
    rod(arm,gold,0,-.948,0,.342,.099,'y');
    rod(arm,shadow,0,-1.035,0,.204,.124,'y');
    rod(fore,amber,0,0,0,.211,.406,'x');
    rod(fore,yellow,0,-.373,0,.183,.65,'y',12,undefined,.146);
    rod(fore,shadow,0,-.668,0,.169,.075,'y');
    rod(fore,gold,0,-.646,0,.178,.043,'y');
    rod(fore,chrome,0,-.845,0,.112,.416,'y',12,alloy);
    rod(ram,yellow,0,-.989,0,.157,.252,'y');
    rod(ram,shadow,0,-.919,0,.164,.039,'y');
    rod(ram,gold,0,-1.183,0,.235,.422);
    for(const a of sides){
      rod(ram,shadow,a*.216,-1.183,0,.178,.044);
      rod(ram,yellow,a*.236,-1.183,0,.147,.04);
    }
    // Two curved steel blades lock together in vehicle form, each with four flat teeth.
    const scoop=[[-.194,.429],[-.291,.438],[-.283,.125],[-.299,-.19],[-.346,-.353],[-.409,-.431],[-.494,-.484],[-.581,-.535],[-.678,-.557],[-.989,-.564],[-1.062,-.632],[-.677,-.65],[-.542,-.622],[-.419,-.56],[-.33,-.49],[-.248,-.379],[-.208,-.252],[-.173,.046]];
    plate(bucket,amber,scoop,0,0,0,1.904,.019);
    box(bucket,yellow,0,.432,-.248,1.977,.103,.16,.022);
    box(bucket,edge,0,-.61,-.974,1.964,.089,.164,.019);
    plate(bucket,shadow,scoop,s*.096,0,0,.011,.024);
    for(const k of sides){
      plate(bucket,orange,[[-.173,.418],[-.345,.435],[-.531,.08],[-.914,-.49],[-1.041,-.602],[-.667,-.625],[-.443,-.561],[-.239,-.402],[-.16,-.098]],k*.938,0,0,.042);
      plate(bucket,amber,[[-.202,.341],[-.292,.35],[-.489,.036],[-.829,-.491],[-.619,-.521],[-.451,-.466],[-.279,-.329],[-.212,-.099]],k*.968,0,0,.021);
      rod(bucket,shadow,k*.987,.221,-.301,.035,.025,'x',6);
      rod(bucket,shadow,k*.987,-.421,-.62,.035,.025,'x',6);
      plate(bucket,yellow,[[-.173,.24],[.071,.194],[.177,.084],[.137,-.163],[-.221,-.329]],k*.269,0,0,.095);
      rod(bucket,seam,k*.325,0,0,.116,.039);
      rod(bucket,amber,k*.343,0,0,.093,.041,'x',8);
      rod(bucket,steel,k*.368,0,0,.049,.033,'x',6);
      box(bucket,orange,k*.524,.024,-.175,.063,.763,.048,0,.038);
      box(bucket,amber,k*.524,.353,-.145,.154,.376,.14,.065);
      box(bucket,gold,k*.524,.469,-.151,.13,.072,.155,.023);
    }
    for(let i=0;i<4;i++){
      const dx=(i-1.5)*.488;
      plate(bucket,yellow,[[-.827,-.548],[-1.243,-.605],[-1.26,-.662],[-.824,-.657]],dx,0,0,.184);
      rod(bucket,seam,dx,-.547,-.919,.036,.029,'y',6);
    }
    // Tapered armor and twin forks. Rear hydraulic shaft joins ankle to heel.
    rod(thigh,steel,0,0,0,.299,.653);
    const thighShape=[[-.311,.128],[.238,.128],[.427,-.764],[.416,-1.207],[-.355,-1.246],[-.424,-.7]];
    plate(thigh,orange,thighShape,0,0,0,.529,.036);
    plate(thigh,amber,[[-.286,.093],[.221,.093],[.363,-.688],[-.369,-.71]],s*.296,0,0,.051,.02);
    plate(thigh,amber,[[-.359,-.784],[.368,-.763],[.362,-1.16],[-.32,-1.206]],s*.303,0,0,.047,.019);
    box(thigh,amber,0,-.384,-.374,.51,.785,.093,.033,.122);
    for(let i=0;i<4;i++){
      box(thigh,seam,s*.33,-.324-.095*i,.169,.038,.049,.223,0,.128);
    }
    box(thigh,amber,0,-1.037,-.394,.484,.435,.094,.029,-.096);
    box(thigh,shadow,0,-.815,-.439,.46,.023,.016);
    for(const k of sides){
      rod(thigh,steel,k*.338,-.115,-.078,.056,.033,'x',6);
      rod(thigh,seam,k*.344,-1.116,.266,.063,.042,'x',6);
      for(let i=0;i<5;i++)box(thigh,shadow,k*.212,-.4-i*.095,.364+.012*i,.091,.035,.041,0,.059,0,k*.36);
      rod(thigh,seam,k*.176,-1.105,-.438,.031,.023,'z',6);
    }
    box(shin,dark,0,-.022,-.014,.664,.361,.868,.051);
    box(shin,steel,0,-.041,-.441,.609,.176,.059,.015);
    rod(shin,shadow,0,-.016,0,.186,.689);
    rod(shin,gold,0,-.016,0,.133,.724);
    rod(shin,seam,0,-.016,0,.072,.743,'x',6);
    box(shin,yellow,0,-.357,0,.568,.386,.614,.065);
    box(shin,gold,0,-.356,-.314,.292,.206,.05,.018);
    rod(shin,amber,0,-.551,0,.162,.87);
    box(foot,gold,0,-.012,-.071,.27,.491,.682,.084);
    for(const k of sides){
      const toe=[[-1.208,-.289],[-1.211,.026],[-.954,.03],[-.586,.191],[-.33,.224],[.477,.21],[.606,.09],[.61,-.213],[.484,-.309],[-.797,-.309]];
      plate(foot,amber,toe,k*.355,0,0,.299,.025);
      plate(foot,yellow,[[-1.141,-.223],[-1.136,-.011],[-.939,-.013],[-.463,.167],[.32,.149],[.506,.049],[.493,-.192],[.411,-.236]],k*.505,0,0,.033);
      box(foot,orange,k*.354,-.044,-.545,.295,.418,.034,0,-.154);
      box(foot,shadow,k*.351,-.304,-.29,.304,.046,1.593);
      box(foot,edge,k*.354,.023,-1.093,.287,.033,.219);
      box(foot,orange,k*.352,-.138,-1.228,.239,.233,.034,.016);
      box(foot,yellow,k*.352,-.184,-1.247,.253,.082,.035,.01);
      box(foot,amber,k*.352,-.04,-1.247,.253,.082,.035,.01);
      rod(foot,seam,k*.531,0,.109,.114,.021);
      rod(foot,gold,k*.551,0,.109,.074,.038,'x',8);
    }
    plate(foot,yellow,[[-.107,.102],[.192,.243],[1.101,-.005],[1.19,-.19],[.791,-.244],[.119,-.119]],0,0,0,.139);
    rod(foot,navy,0,-.108,1.085,.182,.178);
    rod(foot,steel,0,-.108,1.085,.115,.212);
    rod(foot,yellow,0,-.108,1.085,.077,.239,'x',8);
    const piston=group(foot,0,-.074,1.057);piston.rotation.x=-.807;
    rod(piston,chrome,0,.498,0,.061,.985,'y',12,alloy);
    rod(piston,dark,0,.896,0,.113,.484,'y');
    rod(piston,steel,0,.66,0,.124,.06,'y');
    rod(piston,steel,0,1.063,0,.166,.272);
  }
  bake(linkCounts);
  const tmpMatrix=new T.Matrix4(),wristQ=new T.Quaternion(),tipQ=new T.Quaternion(),bladeEuler=new T.Euler();
  let lastTime=null;
  function rotateLinks(limb,distance){
    const inst=limb.shoes.children[0],arc=PI*treadRadius;
    limb.travel=(limb.travel+distance)%beltLength;
    for(let i=0;i<numLinks;i++){
      const u=(beltLength*(1+i/numLinks)-limb.travel)%beltLength;
      let theta=0,z=0,y=0;
      if(u<span){z=u-span/2;y=treadRadius}
      else if(u<span+arc){
        theta=(u-span)/treadRadius;z=span/2+treadRadius*sin(theta);y=treadRadius*cos(theta)
      }else if(u<2*span+arc){theta=PI;z=span/2-(u-span-arc);y=-treadRadius}
      else {
        theta=PI+(u-2*span-arc)/treadRadius;
        z=-span/2+treadRadius*sin(theta);y=treadRadius*cos(theta);
      }
      tmpMatrix.makeRotationX(theta).setPosition(0,y,z);
      inst.setMatrixAt(i,tmpMatrix);
    }
    inst.instanceMatrix.needsUpdate=true;
  }
  function pose({time=0,phase=0,run=0,morph=0,boost=0,air=0,attack=0,combo=0,skill=0,hurt=0,bank=0,aim=0,block=0}={}){
    const dt=lastTime===null?0:Math.max(0,Math.min(.08,time-lastTime));
    const m=step(.05,.95,morph),fold=step(.03,.72,morph),lock=step(.51,.97,morph),spread=sin(PI*m);
    const hit=step(.11,.445,attack)*(1-step(.54,.999,attack));
    const wind=step(0,.168,attack)*(1-step(.184,.405,attack));
    const raise=step(0,.32,skill)*(1-step(.34,.516,skill));
    const slam=step(.335,.522,skill)*(1-step(.63,.975,skill));
    run*=1-slam;
    bank*=1-slam;
    block*=1-Math.max(hit,raise,slam);
    aim*=(1-Math.max(hit,raise,slam))*(1-block);
    const breath=sin(time*2.34)*(1-run)*.027,pace=sin(phase)*run,driver=combo%2?1:-1;
    const hip=mix(2.323-.155*run-.045*pace*pace-.22*block-.351*slam,1.909,m);
    const heave=(.065*cos(phase*2)*run+breath-.2*block+.08*raise-.359*slam-.085*hit)*(1-m);
    thorax.position.set(.075*pace*(1-m),mix(3.615,.729,m)+heave+.485*spread,mix(-.19*run-.17*hit-.26*slam,.024,m));
    thorax.rotation.set(mix(-.126*run-.081*block+.24*hurt+.149*raise-.496*slam-.156*hit,0,m)-.413*spread,
       (.112*pace+(combo===2?0:driver*(.574*hit-.283*wind)))*(1-m),
       (-.053*pace-.091*bank+.088*hurt)*(1-m),'YXZ');
    pelvis.position.set(.072*pace*(1-m),hip+.51*spread,mix(-.025,.244,m));
    pelvis.rotation.x=-.363*m;
    spine.position.copy(pelvis.position);
    spine.scale.y=Math.max(.085,thorax.position.y-pelvis.position.y);
    spine.rotation.x=Math.atan2(thorax.position.z-pelvis.position.z,spine.scale.y);
    spine.visible=m<.593;
    cab.position.set(.048*pace*(1-m),mix(hip-.168+breath,1.925,m)+.875*spread,mix(.953,-.441,m)+.4*spread);
    cab.rotation.x=-.079+.411*spread;
    const hide=step(.04,.55,morph);
    helmet.position.set(0,.639-.711*hide,-.814+.247*hide);
    helmet.rotation.set(.027*cos(time*2.34)+.091*run-.147*hurt-.731*hide,-thorax.rotation.y*.68+.063*sin(time*.983),0);
    helmet.visible=hide<.999;
    enamel.emissive.setRGB(.536*hurt,.109*hurt,.032*hurt);
    for(const limb of limbs){
      const {s,track,arm,fore,ram,bucket,thigh,shin,foot}=limb;
      const stride=s*pace,stepUp=Math.max(0,cos(phase)*s)*run;
      track.position.set(s*(.741+.051*m+.038*spread),0,0);
      if(lastTime===null||run*m>0)rotateLinks(limb,dt*m*run*(3.58+boost*2.25)*(1+s*bank*.31));
      // Solve two-link leg extension against the ground, then fold the whole leg to the tail.
      const spreadZ=mix(.121+.283*slam,0,fold);
      const dz=.645*stride+.273*air*s+.106*slam,dy=(hip-.333-.421*stepUp-.172*air)/cos(spreadZ);
      const knee=-Math.acos(T.MathUtils.clamp((dy*dy+dz*dz-1.365**2-.645**2)/(2*1.365*.645),-1,1));
      const upper=Math.atan2(dz,dy)-Math.atan2(.645*sin(knee),1.365+.645*cos(knee));
      const tx=mix(upper,-H,fold),kx=mix(knee,H,step(.29,.972,morph));
      thigh.position.set(s*mix(.486,.576,fold),0,0);
      thigh.rotation.set(tx+.363*m,0,s*spreadZ,'ZXY');
      shin.rotation.x=kx;
      foot.rotation.set(mix(-.213*stepUp-.143*air,-H,step(.24,.81,morph))-tx-kx,0,-s*spreadZ);
      // Roll arms around the tracks in two stages, then lace both blades together.
      const active=s===driver||combo===2;
      const punch=active?hit:0,windup=active?wind:0;
      const restYaw=.712+breath-.11*run+.17*air;
      const mountX=1.34+.174*m+.288*spread;
      arm.position.set(s*mountX,.054+.05*m,-.04);
      let az=restYaw+.19*windup-.851*punch+.061*hit-.779*block-.65*aim;
      let ax=.042-.39*stride-.121*hurt-.371*windup+1.47*punch+.15*hit+1.31*block+1.27*aim;
      const heavy=raise+slam;
      ax=mix(ax,2.859,raise);
      ax=mix(ax,1.113,slam);
      az=mix(az,.273,raise);
      az=mix(az,-.098,slam);
      const driveLift=.25*hit+.221*raise+.039*boost;
      const rollOpen=step(.51,.716,morph)*(1-step(.806,.941,morph));
      arm.rotation.set(mix(ax,H+.552*spread+driveLift,m)+.392*rollOpen+.287*sin(PI*slam),0,
        s*mix(mix(az,1.446,step(0,.503,morph)),-.238,lock),'XZY');
      fore.rotation.x=mix(.134+.085*stepUp+.135*windup-.079*punch+.105*block-.166*heavy,0,m);
      ram.position.y=-.154*(1-Math.max(m,slam));
      // The bucket hinge compensates for the entire arm so the cutting edge stays level.
      const ready=Math.min(1,block+aim+punch+raise+slam+lock);
      tipQ.setFromEuler(bladeEuler.set(-.039-.56*slam+.722*raise+m*(.08+.333*hit+.13*raise),0,0));
      wristQ.copy(arm.quaternion).multiply(fore.quaternion).invert();
      bucket.quaternion.setFromEuler(bladeEuler.set(-1.968-.15*stride,-s*2.295,s*.203,'YXZ')).slerp(tipQ,ready).premultiply(wristQ);
    }
    lastTime=time;
  }
  pose();
  return {root,pose};
}
