// 57.000 s is frame zero, reference frames are 30 Hz. Model space is Y up, nose +Z.
// Arm keys specify the grip point, the blade vector, and optional wrist roll in degrees.
// Solve the rigid links once. Quaternion interpolation keeps each grip on its blade.
function makeCycloneMotion(pivot,model,joints,camera){
 const D=pi/180, q=()=>new T.Quaternion(), axis=(x,y,z)=>V(x,y,z).normalize()
 const center=4.239
 function basis(a,b){
   const x=a.clone().normalize(),z=x.clone().cross(b).normalize()
   return q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,z.clone().cross(x),z))
 }
 const hands=['右','左'].map((side,i)=>{
   const t=i?1:-1, [shoulder,elbow,wrist,blade]=['肩关节','肘关节','腕关节','旋翼刀'].map(k=>joints[side+k])
   const geom=blade.children.find(o=>o.isMesh).geometry.attributes.position
   let tip=V(),v=V()
   for(let n=0;n<geom.count;n++){v.fromBufferAttribute(geom,n);if(v.lengthSq()>tip.lengthSq())tip.copy(v)}
   const start=V().fromArray(asset[1][side+'肩关节'][0]), a=elbow.position.length(), b=wrist.position.length()
   const rest=basis(tip,blade.position).invert()
   function solve([x,y,z,dx,dy,dz,roll=0]){
     const reach=V(x,y,z).sub(start), direction=axis(dx,dy,dz)
     let palm=reach.clone().normalize().add(V(.08*t,-.12,.06))
     if(Math.abs(direction.dot(palm.clone().normalize()))>.96)palm=V(0,-1,.4)
     const hand=basis(direction,palm).multiply(rest).premultiply(q().setFromAxisAngle(direction,roll*D))
     reach.sub(blade.position.clone().applyQuaternion(hand))
     const distance=T.MathUtils.clamp(reach.length(),Math.abs(a-b)+.001,a+b-.001)
     const u=reach.normalize(), pole=V(t*.88,-1,-.85)
     pole.addScaledVector(u,-pole.dot(u)).normalize()
     const along=(distance*distance+a*a-b*b)/(2*distance)
     const upper=u.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)))
     const lower=u.clone().multiplyScalar(distance).sub(upper)
     const qs=q().setFromUnitVectors(elbow.position.clone().normalize(),upper.normalize())
     const qf=q().setFromUnitVectors(wrist.position.clone().normalize(),lower.normalize())
     return [qs,qs.clone().invert().multiply(qf),qf.clone().invert().multiply(hand)]
   }
   return {tip,blade,solve,links:[shoulder,elbow,wrist],side,t}
 })
 // [frame, hip screen x/y in 320x240, projected height for 10 units, yaw, pitch, bank,
 //  waist yaw, waist pitch, waist bank, right thigh lift, spread, knee, left lift, spread, knee, ...hands]
 const ready=[-2.65,6.05,3.33,.76,.57,.31,-55],idle=[3,4.42,1.15,1,.16,.21]
 const wideR=[-5.95,7.1,.78,-1,-.12,.05],lowL=[2.08,5.46,2.82,-.78,.19,.5]
 const lowR=[-2.34,5.57,2.82,.73,.73,.47,15],wideL=[5.95,7.12,.78,1,-.1,.05]
 const outR=[-6.06,7.6,.48,-1,.04,.04],outL=[6.06,7.6,.48,1,.04,.04]
 const upR=[-1.55,10.85,1.75,.66,.28,-.75],upL=[1.55,10.85,1.75,-.66,.28,-.75]
 const guardR=[-3.04,5.38,2.84,.55,.77,.51,3],guardL=[5.68,8.75,.84,.26,.93,-.1]
 const cutR=[-.71,5.73,2.9,.71,.39,.72],cutL=[5.78,8.14,1.17,.79,.34,.59]
 const revR=[-5.78,8.14,1.17,-.79,.34,.59],revL=[.71,5.73,2.9,-.71,.39,.72]
 const finishR=[-4.82,6.06,-2.25,-.68,.19,-.75],finishL=[.68,4.94,2.72,-.257,.55,.843,6]
 const takeoff=[
 [0,151,136,151, 11,0,1, 9,3,0, 5,9,4, 5,9,4, ready,idle],
 [3,151,137,151, 9,0,0, 6,3,0, 9,12,8, 6,9,6, ready,idle],
 [6,154,149,150, 0,0,0, 0,5,-1, 26,22,21, 16,10,16, [-3,4.25,1.44,-.35,-.78,.54],idle],
 [10,157,158,141,-12,0,1,-12,24,-5, 85,18,106, 55,5,75,wideR,lowL],
 [17,157,158,141,-12,0,1,-12,24,-5, 85,18,106, 55,5,75,wideR,lowL],
 [21,161,165,146,0,0,0, 0,19,1, 72,21,86, 37,9,46,[-4.56,5.13,1.4,-.9,-.36,.44],[4.56,5.13,1.4,.9,-.36,.44]],
 [25,164,163,142,4,0,1, 10,28,7, 88,18,109, 58,3,80,lowR,wideL],
 [34,164,163,142,4,0,1, 10,28,7, 88,18,109, 58,3,80,lowR,wideL],
 [36,161,170,149,7,0,0, 11,28,7, 73,19,90, 44,8,53,lowR,wideL],
 [39,153,74,148,18,-6,0, 4,0,0, 12,13,8, 6,8,5,[-4,5,-1,-.46,-.8,-.24],[4,5,-1,.46,-.8,-.24]],
 [42,146,48,158,25,-12,0,0,0,0,0,6,0,0,6,0,wideR,wideL]
 ]
 const keys=[
 ...takeoff,
 [109,158,-77,146,2,-12,-23, 0,0,0, 18,15,20, 15,10,12,outR,outL],
 [113,151,11,129,-32,-25,-17, 0,0,0, 24,18,27, 29,9,26,outR,outL],
 [115,128,48,129,-134,-72,-25,0,0,0, 36,13,32, 32,13,26,outR,outL],
 [117,132,122,111,-164,-100,0,0,0,0, 40,14,38, 35,15,30,outR,outL],
 [119,144,153,107,-124,-60,22,0,0,0, 35,17,38, 42,10,36,outR,outL],
 [121,166,161,111,-80,-30,79,0,0,0, 35,17,38, 42,10,36,outR,outL],
 [123,145,149,112,-55,24,30,0,0,0, 29,17,25, 28,14,22,outR,outL],
 [125,141,125,117,-9,63,-20,0,0,0, 22,18,18, 26,13,19,outR,outL],
 [126,133,123,117,0,62,-25,0,0,0, 22,18,18, 26,13,19,outR,outL],
 [127,126,51,122,10,48,-24,0,0,0, 24,17,17, 32,15,24,outR,outL],
 [129,124,-40,137,22,14,-10,0,0,0, 24,18,18, 35,13,29,outR,outL],
 [131,122,-57,146,59,-24,5,0,0,0, 30,13,21, 42,16,42,outR,outL],
 [133,127,-8,147,74,-37,22,0,0,0, 38,16,38, 53,19,52,wideR,wideL],
 [135,143,87,144,61,-49,102,0,0,0, 40,17,40, 60,17,58,wideR,wideL],
 [137,149,131,152,83,-64,82,0,0,0, 32,21,40, 56,10,55,[-4.6,5.14,.84,-.7,-.55,.24],[5.9,7.44,.67,.8,-.33,.4]],
 [139,156,167,149,124,-75,101,0,0,0, 43,11,56, 54,11,52,[-4.5,5.21,.64,-.6,-.63,.55],[5.3,6.3,.5,.75,-.4,.34]],
 [141,153,162,142,226,-62,21,0,0,0, 34,10,50, 55,11,56,[-4.26,4.54,.6,-.3,-.8,.51],[4.3,4.71,.6,.4,-.8,.51]],
 [144,139,137,164,257,-12,10,2,3,0, 32,10,41, 47,11,42,[-3.43,4.4,1.43,-.4,-.6,.63],[3.4,4.52,1.29,.24,-.5,.81]],
 [146,148,121,174,291,-3,4,0,1,0, 27,11,31, 25,13,26,[-3.18,6.77,3.04,.55,.77,.34],[2.85,6.1,3.04,-.57,.78,.42]],
 [148,151,132,208,321,-10,-3,-5,-3,0, 32,18,29, 17,12,20,[-2.39,9.5,2.83,.59,.72,.35],[1.78,9.61,2.8,-.6,.78,.26]],
 [150,151,159,222,329,-13,-4,0,-6,0,35,21,37,13,12,19,upR,upL],
 [152,151,174,259,360,-10,0,0,-4,0,38,24,40,27,15,34,[-1.42,9.6,2.8,.9,-.19,.3],[1.43,9.7,2.87,-.92,.13,.3]],
 [155,151,186,272,377,-8,0,7,-1,0,43,24,44,32,20,36,[-1.39,8.87,3.14,.67,.62,.25],[2.83,8.46,3.51,-.58,.84,.25]],
 [157,150,193,282,381,-1,0,6,1,1,48,24,49,35,23,41,[-1.58,7.63,3.58,.68,.74,.21],[4.54,8.07,2.53,.08,1,.23]],
 [159,146,203,301,373,6,3,10,5,1,56,27,51,42,25,49,guardR,guardL],
 [162,146,216,320,373,4,4,11,6,1,72,29,76,60,28,64,guardR,guardL],
 [169,146,216,320,373,4,4,11,6,1,72,29,76,60,28,64,guardR,guardL],
 [176,146,187,254,373,5,4,11,5,1,72,29,76,60,28,64,guardR,guardL],
 [178,146,187,254,372,5,4,10,5,1,72,29,76,60,28,64,guardR,guardL],
 [180,144,168,258,721,-720,0,0,2,0,52,27,53,35,22,43,[-2.98,7.42,3.56,.67,.7,.43],outL],
 [182,152,140,261,700,-724,-3,-12,-1,0,49,24,49,24,13,33,[-2.25,9.28,3.1,.71,.73,.24],[3.51,9.33,2.88,-.6,.7,.26]],
 [184,155,110,263,680,-731,-5,-9,-5,0,43,19,40,16,9,23,upR,upL],
 [186,155,110,263,680,-731,-5,-9,-5,0,43,19,40,16,9,23,upR,upL],
 [189,160,134,260,702,-729,-3,3,-3,0,30,14,33,45,15,47,[-4.73,8.21,2.22,-.93,.17,.42],[2.38,9.01,3.31,-.9,.2,.27]],
 [191,164,152,236,711,-716,11,-12,5,0,29,17,28,51,16,52,[-2.4,5.05,2.72,-.87,-.18,.33],[3.69,6.84,2.98,-.91,.07,.25]],
 [193,154,155,225,733,-717,6,2,6,0,26,13,25,54,17,56,[-1.14,5.04,2.65,.95,-.26,.25],[5.35,7.43,1.63,.97,-.1,.27]],
 [195,166,155,186,736,-710,7,7,12,0,33,9,39,93,10,128,cutR,cutL],
 [202,166,155,186,736,-710,7,7,12,0,33,9,39,93,10,128,cutR,cutL],
 [204,148,154,227,749,-720,3,7,0,0,26,13,25,54,19,51,[-.39,6.22,2.88,.26,.93,.29],[4.29,8.21,2.16,-.51,.84,.28]],
 [206,149,149,228,742,-721,0,5,0,0,28,16,29,47,23,48,[-.69,8.3,3,.48,.82,.16],[3.62,8.96,2.63,-.7,.72,.28]],
 [208,151,150,226,726,-727,-9,1,1,-3,27,21,32,61,32,58,[-.58,8.58,2.72,.89,.3,.28],[4.84,7.48,2.33,.2,.88,.41]],
 [210,154,152,221,702,-723,-13,-3,0,-4,24,22,27,69,29,63,[-3.22,7.47,3.32,.88,.38,.37],[1,6.59,3.26,.83,.25,.61]],
 [212,158,155,191,701,-715,-5,-8,12,0,24,19,29,93,15,126,revR,revL],
 [218,158,155,191,701,-715,-5,-8,12,0,24,19,29,93,15,126,revR,revL],
 [221,165,164,183,688,-720,-5,-12,5,0,24,21,26,71,28,64,revR,revL],
 [223,170,169,151,704,-716,-3,-8,12,0,43,22,44,60,25,58,revR,revL],
 [224,170,160,148,720,-720,0,0,5,0,42,22,43,39,19,38,[-3,6,2.98,-.54,.63,.47],[1,5.6,2.78,-.69,.7,.39]],
 [226,172,75,115,720,-738,0,0,-3,0,4,8,4,4,8,4,upR,upL],
 [229,174,8,113,720,-740,0,0,-5,0,3,8,3,3,8,3,upR,upL],
 [234,174,17,116,720,-740,0,0,-5,0,3,9,3,3,9,3,upR,upL],
 [236,173,118,188,720,-738,0,0,-7,0,9,18,8,9,18,8,[-.44,9.23,3.18,0,1,.1],[.44,9.23,3.18,0,1,.1]],
 [237,165,163,251,720,-730,0,0,0,0,18,23,19,18,23,19,[-.53,8.5,3.21,0,.86,.52],[.53,8.5,3.21,0,.86,.52]],
 [239,174,186,318,710,-716,1,-2,3,0,68,27,71,66,24,69,finishR,finishL],
 [243,183,201,341,713,-716,-2,-2,2,0,68,27,71,66,24,69,finishR,finishL],
 [249,179,192,298,712,-716,1,-2,2,0,68,27,71,66,24,69,finishR,finishL],
 [253,179,192,298,712,-716,1,-2,2,0,68,27,71,66,24,69,finishR,finishL],
 [259,160,159,151,0,0,0,10,28,7,88,18,109,58,3,80,lowR,wideL]
 ]
 for(const k of keys) k.push(hands.map((h,i)=>h.solve(k[16+i])))
 return {hands,pose(f){
   let j=1
   while(j<keys.length-1 && keys[j][0]<f)j++
   const a=keys[j-1],b=keys[j],p=clamp((f-a[0])/(b[0]-a[0]))
   const blend=mix(p,smooth(0,1,p),b[0]-a[0]>3?.42:.12)
   const val=i=>mix(a[i],b[i],blend)
   const x=val(1), y=val(2), h=val(3), zoom=Math.min(1,camera.aspect*.75)
   const dist=scale*10*camera.projectionMatrix.elements[5]*120/(h*zoom)
   pivot.position.set((x-160)*10*scale/h,(120-y)*10*scale/h,-dist)
   const orient=k=>q().setFromEuler(new T.Euler(k[5]*D,k[4]*D,k[6]*D,'ZXY'))
   pivot.quaternion.slerpQuaternions(orient(a),orient(b),blend)
   model.position.set(0,-center*scale,0)
   joints['腰轴'].rotation.set(val(8)*D,val(7)*D,val(9)*D,'YXZ')
   joints['颈部旋转'].rotation.set(-val(8)*D*.61, -val(7)*D*.86, -val(9)*D*.63)
   hands.forEach(({side,t,links},i)=>{
     const n=10+3*i
     joints[side+'髋关节'].rotation.set(-val(n)*D,t*(val(n+1)*.48+smooth(40,88,val(n))*34)*D,t*val(n+1)*D,'YZX')
     joints[side+'膝关节'].rotation.set(val(n+2)*D,0,0)
     joints[side+'肩炮俯仰'].rotation.x=.155*smooth(12,25,val(8))
     joints[side+'风扇转轴'].rotation.x=t*f*.53
     links.forEach((link,l)=>link.quaternion.slerpQuaternions(a[18][i][l],b[18][i][l],blend))
   })
 }}
}
