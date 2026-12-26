import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Pivot coordinates are relative to the hip. Local -Z is forward; after folding,
// the back panels (+Z) become the upper surfaces of the aircraft.
const PI=Math.PI, H=PI/2, {sin,cos,max,min}=Math
const mix=(a,b,k)=>a+(b-a)*k
function smooth(a,b,k) { k=min(1,max(0,(k-a)/(b-a))); return k*k*(3-2*k) }
const white=0xe6edf9, ivory=0xd4dfed, pearl=0xa0aec4, navy=0x091946,
 blue=0x173e9f, cobalt=0x254db5, ink=0x0d1522, iron=0x273349, steel=0x556982,
 silver=0x94a8bf, gold=0xf8af36, orange=0xeb5322, light=0x82f8ff

export function createJet(){
 const batches=new Map()
 const paint=new T.MeshStandardMaterial({vertexColors:true,metalness:.34,roughness:.32})
 // Bake the small panel details and the paint finish into each moving rigid part.
 paint.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec2 finish; varying vec2 vFinish;\n'+shader.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvFinish=finish;')
  shader.fragmentShader='varying vec2 vFinish;\n'+shader.fragmentShader
   .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vFinish.x;')
   .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vFinish.y;')
 }
 function joint(parent,x=0,y=0,z=0) {
  const node=new T.Group(); node.position.set(x,y,z); if(parent) parent.add(node)
  return node
 }
 function add(g,col,geom,x=0,y=0,z=0,rx=0,ry=0,rz=0) {
  let geo=geom.index?geom.toNonIndexed():geom
  geo.deleteAttribute('uv')
  if(rx||ry||rz)geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)))
  geo.translate(x,y,z)
  const n=geo.attributes.position.count, color=new T.Color(col), colors=new Float32Array(n*3),surface=new Float32Array(n*2)
  const metal=[steel,silver,iron,ink,gold].includes(col), gloss=metal?.23:col===white?.32:.28
  const strength=metal?.71:col===white?.26:.38
  for(let i=0;i<n;i++){color.toArray(colors,3*i);surface[i*2]=gloss;surface[i*2+1]=strength}
  geo.setAttribute('color',new T.BufferAttribute(colors,3));geo.setAttribute('finish',new T.BufferAttribute(surface,2))
  if(!batches.has(g))batches.set(g,[])
  batches.get(g).push(geo)
 }
 function box(g,c,x,y,z,w,h,d,r=0,rx=0,ry=0,rz=0) {
  add(g,c,r?new RoundedBoxGeometry(w,h,d,r>.115?2:1,r):new T.BoxGeometry(w,h,d),x,y,z,rx,ry,rz)
 }
 function orb(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,n=20){
  add(g,c,new T.SphereGeometry(1,n,n/2).scale(w,h,d),x,y,z,rx,ry,rz)
 }
 function tube(g,c,x,y,z,r1,r2,h,rx=0,ry=0,rz=0,n=20){
  add(g,c,new T.CylinderGeometry(r1,r2,h,n),x,y,z,rx,ry,rz)
 }
 function ring(g,c,x,y,z,r,b,rx=0,ry=0) {
  add(g,c,new T.TorusGeometry(r,b,5,24),x,y,z,rx,ry)
 }
 function shell(g,c,x,y,z,list,dx=1,dz=1,rx=0,ry=0,rz=0) {
  const pts=list.map(([r,h])=>new T.Vector2(r,h))
  add(g,c,new T.LatheGeometry(pts,24).scale(dx,1,dz),x,y,z,rx,ry,rz)
 }
 function plate(g,c,x,y,z,outline,d,b=0,rx=0,ry=0,rz=0) {
  const s=new T.Shape(outline.map(([u,v])=>new T.Vector2(u,v)))
  const geom=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelSegments:1})
  add(g,c,geom.translate(0,0,-d/2),x,y,z,rx,ry,rz)
 }
 function seam(g,c,x1,y1,z1,x2,y2,z2,r=.008){
  const v=new T.Vector3(x2-x1,y2-y1,z2-z1)
  const geo=new T.CylinderGeometry(r,r,v.length(),5)
  geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()))
  add(g,c,geo,(x1+x2)/2,(y1+y2)/2,(z1+z2)/2)
 }
 function badge(g,col,x,y,z,size){
  // The blue mask on the wing and the smaller white breast insignia
  for(const s of [-1,1]){
   const f=points=>plate(g,col,x,y,z,points.map(([a,b])=>[s*a*size,b*size]),.008)
   f([[0,.37],[.42,.49],[.4,.25],[.16,.14],[.02,.17],[0,-.05]])
   f([[.32,.29],[.5,.39],[.43,.16],[.32,.12],[.32,.05],[.1,.05],[.12,-.02],[.42,0],[.4,-.15],[.22,-.18],[.22,-.27],[.07,-.21],[0,-.32],[0,.18]])
   f([[.37,-.21],[.33,-.34],[.04,-.5],[.04,-.36]])
  }
  plate(g,col,x,y,z,[[-.07,.15],[.07,.15],[.03,-.35],[-.03,-.35]].map(([a,b])=>[a*size,b*size]),.009)
 }
 const root=joint(),pivot=joint(root),hips=joint(pivot),body=joint(pivot),head=joint(body,0,1.54,-.11)
 const nose=joint(body), gear=joint(body,0,1.08,-.42),sides=[]
 let blaster
 // Pelvis, exposed spine and front optical module.
 box(hips,iron,0,-.05,0,1.3,.4,.59,.1)
 box(hips,navy,0,-.15,0,.63,.58,.78,.12)
 box(hips,steel,0,-.15,-.365,.53,.51,.14,.055)
 box(hips,ink,0,-.15,-.433,.42,.42,.04,.05)
 box(hips,0x3098ce,0,-.15,-.455,.34,.35,.04,.06)
 box(hips,0x69cef2,0,-.023,-.48,.235,.015,.01)
 box(hips,steel,0,-.05,.35,.51,.5,.08,.04)
 for(let i=0;i<4;i++)box(hips,ink,0,-.18+i*.079,.394,.38,.045,.02)
 tube(body,iron,0,.17,0,.46,.33,.38)
 tube(body,silver,0,.175,0,.472,.472,.045)
 // White tapered torso with the characteristic blue breastplate and red louvers.
 shell(body,white,0,0,0,[[0,.15],[.38,.15],[.5,.21],[.62,.4],[.765,.98],[.76,1.21],[.68,1.32],[.43,1.39],[0,1.39]],1,.78)
 shell(body,steel,0,0,-.09,[[0,1.35],[.39,1.35],[.42,1.39],[.38,1.45],[0,1.45]])
 orb(body,navy,0,.784,-.368,.6,.565,.385)
 orb(body,blue,0,.838,-.376,.595,.545,.39)
 plate(body,blue,0,.815,-.713,[[-.46,.24],[.46,.24],[.39,-.155],[.2,-.36],[-.2,-.36],[-.39,-.155]],.077,.018)
 plate(body,navy,0,.62,-.768,[[-.38,.102],[.38,.102],[.25,-.13],[.106,-.217],[-.106,-.217],[-.25,-.13]],.022,.01)
 badge(body,white,0,.593,-.787,.173)
 for(let i=-2;i<=2;i++){
  box(body,ink,i*.102,.903,-.781,.067,.217,.02,.008)
  box(body,orange,i*.102,.903,-.797,.035,.186,.016,.007)
  box(body,gold,i*.102,.92,-.81,.012,.125,.005)
 }
 box(body,pearl,0,1.161,-.61,.72,.155,.1,.04,-.44)
 for(let i=-1;i<=1;i++)box(body,steel,i*.198,1.191,-.673,.132,.039,.01)
 // Fuselage spine and overhead canopy emerge from the back.
 shell(body,blue,0,0,.39,[[0,-.456],[.24,-.433],[.38,-.27],[.49,.41],[.54,1.04],[.48,1.29],[.286,1.37],[0,1.37]],1,.94)
 orb(body,navy,0,.684,.803,.373,.73,.138)
 orb(body,gold,0,.69,.84,.335,.71,.12)
 for(const y of [.46,.87]){
  const k=Math.sqrt(1-((y-.69)/.71)**2)
  for(let i=0;i<12;i++){
   const a=PI*(i-6)/12,b=a+PI/12
   seam(body,0x905121,.335*k*sin(a),y,.84+.12*k*cos(a),.335*k*sin(b),y,.84+.12*k*cos(b),.011)
  }
 }
 tube(body,steel,0,-.397,.436,.197,.21,.13)
 tube(body,ink,0,-.473,.436,.177,.168,.028)
 tube(body,silver,0,-.49,.436,.1,.09,.022)
 plate(body,blue,0,-.08,.74,[[-.13,.18],[.12,.43],[.57,.1],[.65,-.33],[.57,-.486],[.01,-.38]],.084,.02,0,-H)
 plate(body,gold,0,-.08,.74,[[.06,.33],[.12,.43],[.58,.102],[.602,.02]],.091,0,0,-H)
 // Cockpit cap and the retracting landing strut.
 orb(nose,white,0,1.282,.017,.666,.68,.579)
 orb(nose,blue,0,1.29,.282,.65,.588,.428)
 orb(nose,navy,0,1.421,.527,.448,.417,.235)
 orb(nose,gold,0,1.426,.549,.4,.363,.256,0,0,0,32)
 for(let i=0;i<16;i++){
  const a=PI*(i-8)/16,b=a+PI/16
  seam(nose,navy,.397*sin(a),1.458,.549+.255*cos(a),.397*sin(b),1.458,.549+.255*cos(b),.018)
  seam(nose,navy,0,1.426+.363*sin(a),.549+.256*cos(a),0,1.426+.363*sin(b),.549+.256*cos(b),.011)
 }
 tube(gear,silver,0,0,-.284,.046,.046,.493,H)
 tube(gear,iron,0,0,-.409,.061,.061,.237,H)
 tube(gear,ink,0,0,-.561,.138,.138,.113,0,0,H)
 tube(gear,silver,0,0,-.561,.073,.073,.129,0,0,H)
 // Helmet, angled visors, cheek guards.
 tube(head,ink,0,-.053,0,.181,.181,.298)
 orb(head,navy,0,.107,-.01,.273,.24,.274)
 orb(head,blue,0,.187,0,.29,.207,.302)
 box(head,blue,0,.13,.156,.456,.348,.26,.075)
 box(head,ink,0,.087,-.21,.506,.193,.225,.061)
 plate(head,ivory,0,-.031,-.244,[[-.178,.033],[-.126,.059],[0,.085],[.126,.059],[.178,.033],[.123,-.043],[.066,-.095],[-.066,-.095],[-.123,-.043]],.156,.015)
 plate(head,pearl,0,-.024,-.34,[[-.122,.018],[0,.039],[.122,.018],[.083,-.028],[0,-.069],[-.083,-.028]],.018)
 box(head,steel,0,-.041,-.35,.091,.013,.011)
 plate(head,white,0,.007,-.348,[[-.053,-.016],[0,.029],[.053,-.016]],.019)
 plate(head,cobalt,0,.23,-.262,[[-.074,.102],[0,.142],[.074,.102],[.065,-.01],[0,-.104],[-.065,-.01]],.11,.009)
 for(const s of [-1,1]){
  const mirror=p=>p.map(([a,b])=>[a*s,b])
  plate(head,0xffb61c,0,.097,-.325,mirror([[.023,.012],[.207,.064],[.166,-.008],[.054,-.03]]),.021)
  plate(head,blue,0,.213,-.24,mirror([[.01,-.058],[.106,.125],[.32,.082],[.205,-.003],[.035,-.089]]),.16,.012)
  box(head,navy,s*.223,.03,-.19,.058,.188,.127,.015,-.135)
  tube(head,steel,.265*s,.1,.025,.119,.119,.066,0,0,H)
  tube(head,gold,.302*s,.1,.025,.094,.094,.036,0,0,H)
  plate(head,blue,0,.219,0,mirror([[.17,-.002],[.22,.026],[.335,.108],[.27,-.045]]),.287,.01)
  for(let k=0;k<3;k++)box(head,navy,.11*s,.047+.057*k,.287,.131,.028,.008)
  orb(nose,blue,.542*s,1.447,.008,.12,.381,.232,-.067,-.016,s*.258)
  orb(nose,ink,.587*s,1.448,.01,.089,.338,.172,-.067,-.016,s*.258)
  for(let k=-1;k<=1;k++)box(nose,steel,s*(.682-.032*k),1.449+.127*k,.012,.023,.046,.215,.008,0,0,.26*s)
  box(body,pearl,.487*s,1.16,-.453,.134,.345,.21,.038,.2,0,-s*.138)
  // Triangular side intakes carried forwards into aircraft form.
  orb(body,blue,.664*s,.757,-.041,.136,.402,.381)
  orb(body,ink,.722*s,.761,-.13,.112,.303,.269)
  for(let k=0;k<4;k++)box(body,steel,.832*s,.608+k*.102,-.113,.035,.031,.324,.19)
  box(body,blue,.825*s,.475,.234,.712,.95,.71,.134)
  box(body,navy,.96*s,.599,.578,.433,.825,.32,.072)
  box(body,steel,.96*s,.73,.744,.195,.578,.082,.027)
  for(let i=0;i<3;i++)box(body,iron,.96*s,.689+i*.115,.797,.179,.054,.021,.005)
  orb(body,white,.987*s,1.025,.361,.496,.452,.501)
  plate(body,ink,s*.989,1.182,.804,[[-.381,-.05],[-.32,.068],[-.161,.186],[.159,.186],[.321,.068],[.371,-.05],[.3,-.149],[-.295,-.149]],.07,.029,-.18)
  for(let i=-2;i<=2;i++)box(body,steel,.987*s+i*.114,1.211,.875,.025,.284-.023*Math.abs(i),.08,.009,-.122)
  box(body,silver,.987*s,.993,.856,.597,.033,.035)
  const wing=joint(body,1.29*s,.983,.314)
  plate(wing,ivory,0,0,0,mirror([[-.06,-.857],[1.535,-.326],[1.535,.49],[-.054,.417]]),.092,.019)
  plate(wing,white,0,0,.074,mirror([[.11,-.53],[1.458,-.122],[1.458,.404],[.124,.362]]),.015,.005)
  plate(wing,iron,0,0,0,mirror([[0,-.855],[1.511,-.35],[1.508,-.077],[0,-.522]]),.152)
  for(let i=0;i<4;i++){
   const a=.04+i*.37,b=a+.35
   plate(wing,gold,0,0,0,mirror([[a,-.84+.336*a],[b,-.84+.336*b],[b,-.139-(1.496-b)*.29],[a,-.139-(1.496-a)*.29]]),.163)
  }
  seam(wing,steel,.245*s,-.423,.085,.245*s,.389,.085)
  seam(wing,steel,.27*s,.313,.088,1.446*s,.364,.088,.006)
  seam(wing,pearl,1.237*s,.311,.089,1.237*s,-.155,.089)
  badge(wing,blue,.845*s,.015,.093,.507)
  for(const u of [-1,1]){
   seam(wing,steel,.082*s,-.49,.074*u,.175*s,-.337,.074*u)
   seam(wing,steel,1.349*s,.421,.069*u,1.349*s,-.108,.069*u)
   seam(wing,steel,.18*s,.302,.069*u,1.35*s,.341,.069*u)
  }
  box(wing,pearl,.189*s,.232,.073,.099,.216,.037,.012)
  for(let i=0;i<4;i++)tube(wing,steel,s*(.318+i*.342),.364,.086,.018,.018,.015,H,0,0,7)
  // Two underslung missiles and a dark wing-tip launch pod.
  for(let i=0;i<3;i++){
   const x=[.51,1.037,1.49][i]*s,y=[.066,.127,.038][i],z=i===2?0:-.232
   const r=[.083,.094,.119][i],h=[.72,.851,1.032][i]
   tube(wing,i===2?iron:steel,x,y,z,r,r,h)
   tube(wing,ink,x,y-h*.5,z,r*1.09,r*1.09,.152)
   tube(wing,silver,x,y-h*.5-.08,z,r*1.03,r*.91,.027)
   tube(wing,ink,x,y-h*.5-.101,z,r*.74,r*.74,.016)
   tube(wing,iron,x,y+h*.5,z,r*.89,r*1.06,.187)
   tube(wing,i===2?steel:ink,x,y+h*.5+.192,z,r*.58,r*1.123,.297)
   tube(wing,steel,x,y+h*.5+.373,z,r*.382,r*.576,.066)
   tube(wing,ink,x,y+h*.5+.411,z,r*.22,r*.22,.017)
   tube(wing,pearl,x,y-.146,z,r*1.021,r*1.021,.032)
   box(wing,iron,x,y,-.115,.113,.363,.132,.024)
  }
  // Rear swept stabilizer.
  plate(body,blue,0,0,.949,mirror([[.06,.221],[1.225,.347],[1.233,.011],[.584,-.274],[.386,-.197]]),.073,.02)
  plate(body,gold,0,0,.993,mirror([[.093,.187],[1.143,.299],[1.105,.217],[.366,.109]]),.018)
  plate(body,cobalt,1.21*s,0,.911,[[0,.31],[.145,.45],[.318,.333],[.325,-.069],[.176,-.256],[-.063,-.146]],.064,.019,0,-H)
  box(body,silver,.801*s,.176,1,.252,.068,.013)
  const arm=joint(body,s*1.109,1.036,-.237),elbow=joint(arm,0,-.731,0),fist=joint(elbow,0,-.675,0)
  orb(arm,white,0,0,0,.413,.407,.419)
  tube(arm,steel,0,.006,-.399,.179,.179,.039,H)
  tube(arm,pearl,0,.006,-.427,.146,.146,.027,H)
  ring(arm,ink,0,.006,-.441,.137,.009)
  for(let i=0;i<6;i++)tube(arm,steel,.268*sin(i*PI/3),.269*cos(i*PI/3),-.323,.028,.024,.026,H,0,0,8)
  ring(arm,steel,0,0,-.204,.356,.009)
  tube(arm,navy,0,-.356,0,.286,.287,.246)
  tube(arm,gold,0,-.372,0,.293,.299,.052)
  tube(arm,blue,0,-.506,0,.294,.247,.215)
  tube(arm,iron,0,-.671,0,.191,.191,.24)
  orb(arm,ink,0,-.73,0,.202,.207,.199,0,0,0,12)
  tube(arm,steel,0,-.743,0,.12,.12,.427,0,0,H)
  tube(arm,silver,0,-.743,0,.083,.083,.443,0,0,H)
  shell(elbow,white,0,0,0,[[.228,-.73],[.281,-.7],[.325,-.562],[.335,-.39],[.308,-.207],[.266,-.09],[.189,-.057],[0,-.057]])
  for(const [y,r] of [[-.64,.299],[-.57,.322],[-.179,.302]])ring(elbow,steel,0,y,0,r,.007,H)
  box(elbow,ivory,.307*s,-.373,0,.047,.338,.195,.023)
  box(elbow,pearl,0,-.371,-.319,.018,.345,.016)
  box(elbow,steel,0,-.36,-.335,.088,.203,.017,.007)
  tube(fist,iron,0,-.066,0,.183,.157,.197)
  box(fist,blue,0,-.206,.009,.284,.263,.352,.057)
  for(let k=0;k<4;k++){
   const z=-.124+.082*k
   box(fist,cobalt,.013*s,-.317,z,.224,.152,.073,.019)
   box(fist,navy,-.099*s,-.301,z,.113,.137,.073,.017)
  }
  box(fist,blue,-.104*s,-.189,-.157,.132,.202,.115,.035,.264)
  box(fist,gold,s*.141,-.233,.008,.05,.06,.3,.009)
  if(s===1){
   blaster=joint(elbow,0,-.634,0)
   tube(blaster,iron,0,-.16,0,.174,.149,.336)
   tube(blaster,gold,0,-.188,0,.178,.178,.056)
   tube(blaster,steel,0,-.36,0,.157,.131,.16)
   tube(blaster,ink,0,-.449,0,.112,.112,.028)
   tube(blaster,light,0,-.466,0,.078,.078,.013)
  }
  // Deployable forearm sabre, bright edge on a polished steel core.
  const blade=joint(elbow,s*.321,-.61,.012)
  plate(blade,silver,0,0,0,[[-.12,.005],[.091,.005],[.126,-1.211],[0,-2.019],[-.12,-1.391]],.079,.019,0,H)
  plate(blade,light,0,0,0,[[.09,.016],[.13,-1.211],[0,-2.019],[.063,-1.203],[.034,.016]],.123,0,0,H)
  box(blade,gold,0,-.118,0,.216,.121,.515,.026)
  const leg=joint(hips,s*.536,0,0), knee=joint(leg,0,-1.004,0),foot=joint(knee,0,-1.278,0)
  box(leg,navy,0,-.27,0,.588,.681,.521,.108)
  shell(leg,white,0,0,0,[[0,-.901],[.23,-.89],[.317,-.824],[.369,-.579],[.373,-.28],[.344,-.101],[.269,-.023],[0,-.023]],.957,1.047)
  box(leg,steel,s*.31,-.431,0,.106,.683,.416,.048)
  box(leg,iron,0,-.394,.331,.433,.582,.116,.057)
  box(leg,silver,0,-.252,.394,.337,.173,.016,.008)
  for(let k=0;k<3;k++)box(leg,steel,0,-.404-k*.066,.396,.258,.032,.021)
  box(leg,steel,0,-.129,-.331,.159,.263,.109,.014,.22)
  box(leg,iron,0,-.826,-.299,.182,.167,.119,.014,-.29)
  tube(leg,iron,0,-.949,0,.206,.24,.302)
  orb(leg,ink,0,-.984,0,.221,.203,.253,0,0,0,14)
  tube(leg,steel,0,-.981,0,.114,.114,.474,0,0,H)
  // Shin nacelles become the two large aft engines.
  const profile=[[.261,-1.351],[.331,-1.327],[.391,-1.235],[.435,-1.097],[.477,-.779],[.447,-.441],[.367,-.19],[.256,-.071],[.174,-.053],[0,-.053]]
  shell(knee,white,0,0,0,profile,1,1.075)
  add(knee,steel,new T.TorusGeometry(.43,.008,5,32).rotateX(H).scale(1,1,1.075),0,-1.112,0)
  for(const z of [-1,1])for(let i=0;i<7;i++){
   const [a,b]=profile[i],[c,d]=profile[i+1]
   seam(knee,steel,0,b,a*1.075*z,0,d,c*1.075*z,.007)
  }
  orb(knee,blue,0,-.509,-.366,.278,.558,.159,-.264)
  plate(knee,blue,0,0,-.399,[[-.21,-.064],[.21,-.064],[.25,-.532],[.131,-.987],[0,-1.084],[-.131,-.987],[-.25,-.532]],.116,.021,.153)
  box(knee,navy,0,-.488,-.55,.269,.55,.118,.05,.178)
  tube(knee,pearl,0,-.473,-.576,.189,.189,.181,0,0,H)
  box(knee,white,0,-.754,-.588,.15,.051,.021,.005)
  tube(knee,silver,0,-.931,-.618,.096,.096,.033,H)
  tube(knee,ivory,0,-.931,-.642,.071,.071,.02,H)
  orb(knee,blue,s*.384,-.706,.013,.128,.409,.294,-.303,0,0,28)
  for(let k=0;k<4;k++){
   const u=.071*k-.1
   let prev=null
   for(let j=0;j<7;j++){
    const v=-.16-.035*j, dy=v*cos(-.303)-u*sin(-.303),dz=v*sin(-.303)+u*cos(-.303)
    const cur=[s*(.383+.128*Math.sqrt(1-(v/.409)**2-(u/.294)**2)),dy-.706,dz+.013]
    if(prev)seam(knee,white,...prev,...cur,.011)
    prev=cur
   }
  }
  plate(knee,blue,0,.103,-.123,[[.307,-.468],[.572,-.567],[1.009,-1.133],[.967,-1.273],[.411,-1.245]],.094,.023,0,-H)
  plate(knee,gold,0,.103,-.123,[[.407,-.482],[.575,-.538],[1.033,-1.128],[.984,-1.141]],.115,.007,0,-H)
  box(foot,iron,0,-.222,-.132,.648,.128,.944,.063)
  box(foot,blue,0,-.073,-.131,.706,.364,1.007,.158)
  box(foot,white,0,-.082,-.148,.245,.401,1.023,.058)
  box(foot,navy,0,.045,.034,.521,.204,.547,.062)
  for(let i=0;i<3;i++)box(foot,steel,0,-.287,.096-i*.263,.471,.023,.074)
  sides.push({s,arm,elbow,blade,fist,leg,knee,foot,wing})
 }
 // Four turbine bells are recessed into the forearms and shins. Exhaust uses
 // an additive tapered plume plus a camera-facing, radial afterburner glow.
 const flare=new Uint8Array(64*64*4)
 for(let i=0;i<4096;i++){
  const d=Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/31.5,k=max(0,1-d)
  const a=4*i
  flare[a]=255;flare[a+1]=122+133*k*k;flare[a+2]=29+203*k**4
  flare[a+3]=255*min(1,2.6*k**3)
 }
 const map=new T.DataTexture(flare,64,64,T.RGBAFormat)
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearFilter;map.needsUpdate=true
 const glows=new T.SpriteMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})
 const jetMat=new T.ShaderMaterial({
  vertexShader:`varying vec2 tex;
   void main(){
    vec4 view=modelViewMatrix*vec4(position,1.);
    vec3 axis=normalize(modelViewMatrix[1].xyz);
    vec3 radial=normalize(mat3(modelViewMatrix)*vec3(normal.x,0.,normal.z));
    vec3 across=normalize(cross(axis,view.xyz)+vec3(1.e-7));
    tex=vec2(dot(across,radial),uv.y);
    gl_Position=projectionMatrix*view;
   }`,
  fragmentShader:`varying vec2 tex;void main(){float u=tex.y;
   float edge=1.-smoothstep(.0,1.,abs(tex.x));
   vec3 hot=mix(vec3(1.,.25,.026),vec3(1.,1.,.80),smoothstep(.08,.90,u*edge));
   gl_FragColor=vec4(hot,edge*pow(u,1.64)*.84);}`,
  transparent:true,toneMapped:false,depthWrite:false,blending:T.AdditiveBlending,
  side:T.DoubleSide,forceSinglePass:true
 })
 const jets=[]
 function exhaust(mount,y,r){
  tube(mount,iron,0,y+.032,0,r*1.044,r,.06)
  tube(mount,ink,0,y,0,r,r,.022)
  ring(mount,silver,0,y,0,r,.016,H)
  for(let i=0;i<10;i++){
   const a=i*PI/5
   box(mount,steel,r*.595*sin(a),y-.012,r*.595*cos(a),r*.385,.021,r*.788,0,.24,a+.36,.24)
  }
  tube(mount,silver,0,y-.032,0,.29*r,.15*r,.086)
  const plume=new T.Mesh(new T.CylinderGeometry(1.19,.3,1,20,1,true).translate(0,-.5,0),jetMat)
  plume.position.y=y-.066;mount.add(plume)
  const glow=new T.Sprite(glows);glow.position.y=y-.121;mount.add(glow)
  jets.push({plume,glow,r})
 }
 for(const {elbow,knee} of sides){exhaust(elbow,-.733,.208);exhaust(knee,-1.358,.257)}
 // One draw call per moving part.
 for(const [node,geometries] of batches){
  const mesh=new T.Mesh(mergeGeometries(geometries),paint)
  node.add(mesh);mesh.castShadow=mesh.receiveShadow=true
 }
 batches.clear()
 const gait=(t,s)=>sin(t)*s
 function pose({
   time=0,phase=0,run=0,morph=0,boost=0,attack=0,skill=0,combo=0,hurt=0,
   aim=0,air=0,bank=0,block=0
 }={}){
  const m=morph, fold=smooth(.055,.45,m), dock=smooth(.49,.91,m)
  const tuck=smooth(.051,.211,m), align=smooth(.69,.939,m),aircraft=smooth(.795,.962,m)
  const bot=1-tuck,walk=run*bot,step=sin(phase),bounce=.5+.5*cos(phase*2)
  const flip=-PI*fold+H*dock
  const lift=air*bot,drive=boost*bot,guard=block*bot,shoot=aim*bot*(1-guard)*(attack>0?0:1)
  const strike=smooth(.1,.44,attack)*(1-smooth(.52,.95,attack))*bot
  const windup=sin(PI*smooth(0,.37,attack))*bot
  const special=sin(PI*skill)*bot
  const spin=smooth(.18,.88,skill)*2*PI*bot
  const dominant=combo===1?-1:1
  const breathe=sin(time*2.23)*(1-run)*bot
  pivot.position.y=mix(2.588,2.922,smooth(.04,.37,m))-
    .16*sin(PI*smooth(0,.194,m))-1.858*smooth(.69,1,m)+.29*sin(PI*dock)
    -walk*(.155-.202*bounce)-guard*.125-strike*.09-lift*.215-.093*hurt*bot
  pivot.position.z=-.217*dock
  pivot.rotation.set(flip,spin,0,'YXZ')
  const bend=sin(PI*fold)
  hips.rotation.y=.135*step*walk
  hips.position.y=.144*align
  hips.position.z=-.226*align
  body.position.y=.019*breathe+.013*walk*bounce
  body.position.z=.088*align
  body.rotation.set(
    .012*breathe-.2*walk-.112*drive-.21*strike+.112*windup+.215*hurt*bot-.112*guard-.094*special,
    -.228*step*walk+(.537*strike-.436*windup)*dominant+.25*shoot,
    -.065*walk*cos(phase)+.145*bank*bot+.082*dominant*strike+.061*breathe*.32,
    'YXZ')
  head.visible=tuck<1
  head.position.y=1.54-.686*tuck
  head.scale.setScalar(1-.74*tuck)
  head.rotation.x=.156*walk+.035*breathe-.181*guard-.14*hurt-.065
  head.rotation.y=-.67*body.rotation.y+.077*sin(time*1.21)
  nose.visible=tuck>.001
  nose.scale.set(1, .487+.6*tuck, .45+.55*tuck)
  nose.position.z=.192*(1-tuck)
  gear.visible=align>.002
  gear.rotation.x=-H*(1-align)
  blaster.visible=shoot>.05
  blaster.scale.y=max(.01,shoot)
  blaster.rotation.x=.326
  let grounded=-Infinity
  for(const {s,arm,elbow,blade,fist,leg,knee,foot,wing} of sides){
   const sw=gait(phase,s),cycle=cos(phase)*s,swing=sw*walk
   const crouch=sin(PI*smooth(.005,.288,m))
   const hip= (.756*swing+.17*walk+.33*lift+s*.448*lift+.388*guard+.21*strike*s*dominant+.154*strike+.15*hurt*bot)
   const k=(-(.172+max(0,-cycle)*.9)*walk-.193*max(0,swing)-.585*guard-.249*strike-.785*lift-.309*hurt*bot)
   leg.position.x=s*(.536+.046*align)
   leg.position.z=.213*align
   leg.rotation.x=hip+.848*crouch+.44*s*bend+.178*sin(PI*dock)*s
   leg.rotation.z=s*mix(.051+.096*guard,.012,tuck)+s*.18*bend
   knee.rotation.x=k-1.522*crouch-.49*bend
   knee.position.y=-1.004+.204*align
   knee.rotation.y=s*.025*bot
   foot.position.y=-1.278+.495*align
   foot.rotation.x=-(hip+k)*.916+.191*max(0,-cycle)*walk+.409*lift+.602*crouch+H*align
   foot.rotation.y=-s*.104*bot
   foot.scale.setScalar(1-.828*align);foot.visible=align<.99
   // Follow the lowest planted sole during movement, retaining the airborne
   // phase of a run instead of sinking or hovering at footfall.
   const reachY=cos(leg.rotation.z)*(1.004*cos(hip)+1.278*cos(hip+k))+.311
   grounded=max(grounded, reachY)
   wing.rotation.z=s*(.016*breathe+.027*sin(phase*2)*walk+.191*bend+.055*special)
   wing.rotation.y=-s*(.204*bend+.095*strike)
   const active=(combo===2||dominant===s)?1:0,shot=s===1?shoot:0
   const reach=active*strike,draw=active*windup
   const free=(1-max(guard,special,shot,reach,draw))*(1-.5*lift)
   arm.position.set(s*(1.109+.23*align),1.036-.247*align,-.237-.073*align-.168*reach)
   const handstand=-flip*(1-smooth(.51,.789,m))
   const spread=sin(PI*smooth(.49,.884,m))
   arm.rotation.set(
    -.636*swing*free+1.455*reach-.901*draw+(.846+.234*walk+.12*drive)*shot+.68*guard+.853*special+handstand,
    .53*s*reach-.719*s*draw+.244*s*guard-.468*s*special,
    s*(.192*bot+.51*draw+.192*reach+.46*lift+.295*guard+.945*special+.115*bend+spread*H),
    'YXZ')
   elbow.position.y=-.731-.187*align
   elbow.rotation.x=(.164*bot+.544*walk-.474*swing)*free+.16*reach+.274*shot+1.531*guard+.318*draw+.364*special
   elbow.scale.y=1+.244*align
   fist.position.y=-.675+.352*max(align,shot)
   fist.scale.setScalar(1-.744*max(align,shot))
   fist.visible=align<.996
   fist.rotation.x=.119*bot
   const drawBlade=bot*max(active*smooth(.03,.25,attack)*(1-smooth(.75,1,attack)),smooth(.025,.223,skill)*(1-smooth(.768,.99,skill)),guard*.7)
   blade.visible=drawBlade>.001
   blade.scale.y=max(.001,drawBlade*(1+.36*special))
   blade.rotation.x=.121+.317*reach-.237*guard
  }
  if(m<.06) pivot.position.y=mix(pivot.position.y,grounded+.081*walk*(1-bounce),
    (1-air)*(1-smooth(.0,.06,m)))
  const fire=aircraft*(.51+.387*boost+.11*run)
  for(let i=0;i<jets.length;i++){
   const {plume,glow,r}=jets[i],f=fire*(1+.064*sin(time*47+i*2))
   plume.visible=glow.visible=f>.0001
   plume.scale.set(r*aircraft,14.9*f*r,r*aircraft)
   glow.scale.setScalar(r*(3.53+1.98*f)*aircraft)
  }
 }
 pose()
 return {root,pose,nozzles:jets.map(({plume})=>plume)}
}
