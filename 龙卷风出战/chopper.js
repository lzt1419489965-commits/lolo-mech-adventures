// 飞行形态使用同一变形模型的第 0 帧，只在副本中更新旋翼和机身姿态。
function makeChopper(scene){
 const craft=group(scene),hull=body.clone()
 craft.visible=false;craft.add(hull)
 hull.visible=true;hull.rotation.set(.105,0,0);hull.scale.setScalar(.744)
 hull.position.copy(V(0,-7.91,-1.89).multiplyScalar(.744).applyQuaternion(hull.quaternion))
 for(const [src,d] of tracks){
   const joint=hull.getObjectByName(src.name)
   joint.position.fromArray(d,0)
   joint.quaternion.fromArray(d,3)
   joint.scale.fromArray(d,7)
 }
 // 飞行镜头前翻出座舱，收回两侧肩炮，保留变形模型本身的轮廓和装甲。
 function place(name,x,y,z){
   const part=hull.getObjectByName(name)
   part.position.copy(part.parent.worldToLocal(hull.localToWorld(V(x,y,z))))
   return part
 }
 const cabin=place('座舱翻转轴',0,7.9,3.89)
 cabin.rotateX(-3.38)
 for(const k of [-1,1]){
   const side=k<0?'右':'左'
   place(side+'肩炮俯仰',k*1.99,9.34,2.30)
   place(side+'机翼折轴',k*1.64,7.24,2.47)
   hull.getObjectByName(side+'起落架舱盖轴').rotateX(1.64)
 }
 // 将两片主桨以世界姿态不变的方式装到共用旋转轴。
 const rotor=group(hull.getObjectByName('腰轴'))
 rotor.position.copy(rotorCenter)
 for(const name of ['左旋翼刀','右旋翼刀'])rotor.attach(hull.getObjectByName(name))
 const fans=['左风扇转轴','右风扇转轴'].map(n=>{
   const part=hull.getObjectByName(n)
   return [part,part.quaternion.clone()]
 })
 const trail=new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,vertexColors:true})
 const xyz=[],color=[],index=[]
 for(let k of [1,-1])for(let i=0;i<=36;i++){
   const a=i/36*1.672
   for(let r of [.11,6.73]){
     xyz.push(k*r*Math.cos(a),k*r*Math.sin(a),0);color.push(.012,.008,.006,.60*(1-i/36)**2)
   }
   const j=xyz.length/3-2
   if(i>0)index.push(j-2,j-1,j,j,j-1,j+1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(color,4));g.setIndex(index)
 mesh(rotor,g,trail)
 // 最后 8 帧按原片各帧的舷窗、机鼻、旋翼轴与武器挂架投影反推位姿。
 const poses=[
   [91,7.658,-1.324,-26.873,-13.725,13.208,4.723],
   [92,6.491,-1.362,-21.554,-18.601,12.916,4.607],
   [93,5.602,-1.278,-18.518,-20.245,12.598,5.014],
   [94,3.82,-1.17,-13.407,-21.963,9.619,2.22],
   [95,2.422,-.772,-9.88,-25.406,10.578,5.46],
   [96,2.422,-.772,-9.88,-25.406,10.578,5.46],
   [97,1.276,-.493,-7.336,-26.099,10.633,5.547],
   [98,-.139,.013,-5.026,-24.696,13.122,3.277],
   [99,-1.857,.076,-2.565,-24.4,13.1,6.15],
   [100,-2.72,1.01,1.36,-24,13,6],
   [101,-4.18,1.41,7.21,-24,13,6]
 ]
 // 远处先切入再压坡转向镜头。用原始 640×480 画幅作光学中心。
 const far=[
   [51,-136,297,182,108,-6,4],[54,-24,282,173,106,-6,4],[56,9,273,160,106,-3,4],[59,51,255,146,92,-1,4],
   [60,51,255,146,92,-1,4],[63,115,235,130,79,4,4],[65,148,222,119,71,7,7],
   [66,148,222,119,71,7,7],[69,206,208,109,58,9,8],[71,248,204,97,49,10,9],
   [72,248,204,97,49,10,9],[76,300,204,81,35,11,10],[78,326,214,76,28,12,10],
   [81,383,232,65,14,13,10],[84,410,239,54,5,14,8],[86,446,244,47,-2,14,8],
   [88,471,249,38,-8,13,6],[89,478,249,34,-10,13,6],[90,478,249,34,-10,13,6],
   [91,485.12,268.55,26.873,-13.725,13.208,4.723]
 ]
 function sample(path,f){
   const i=path.findIndex(a=>a[0]>=f)
   if(i<=0)return path[i<0?path.length-1:0]
   const a=path[i-1],b=path[i],u=(f-a[0])/(b[0]-a[0])
   return a.map((v,j)=>mix(v,b[j],u))
 }
 return (frame,camera)=>{
   craft.visible=frame>=51&&frame<101
   if(!craft.visible)return
   const [,x,y,z,yaw,pitch,roll]=sample(frame>=91?poses:far,frame)
   const invF=Math.tan(22.5*pi/180)/240
   if(frame<91)craft.position.set((x-320)*z*invF,(240-y-5-10*smooth(72,83,frame)+15*smooth(89,91,frame))*z*invF,-z)
   else craft.position.set(x,y,z)
   craft.rotation.set(pitch*pi/180,yaw*pi/180,roll*pi/180,'YXZ')
   rotor.rotation.z=-(frame-95)*Math.PI*.935
   for(const [part,rest] of fans){part.quaternion.copy(rest);part.rotateZ(frame*1.31)}
   trail.opacity=mix(1,.42,smooth(92,95,frame))
   return craft
 }
}


