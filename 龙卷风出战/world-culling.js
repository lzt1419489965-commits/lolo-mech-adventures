// Run once, after the full-resolution static sun shadow pass. The playable
// camera stays above the lava, and the playable world never moves.
const drawWorld=(()=>{
 // The environment is fixed in angular coordinates. Evaluate the original
 // procedural sky once instead of running its 24 noise lookups per pixel.
 const dome=new T.Scene(),env=new T.WebGLCubeRenderTarget(768,{depthBuffer:false})
 const cubeCamera=new T.CubeCamera(.1,1700,env)
 dome.add(sky);cubeCamera.update(r,dome);s.add(sky)
 sky.material.dispose()
 sky.material=new T.ShaderMaterial({uniforms:{env:{value:env.texture}},side:T.BackSide,
   depthWrite:false,vertexShader, fragmentShader:`
   uniform samplerCube env;varying vec3 w;
   void main(){gl_FragColor=textureCube(env,w-cameraPosition);}`})
 const jobs=[], frustum=new T.Frustum(), vp=new T.Matrix4(), oldProjection=new T.Matrix4()
 const origin=new T.Vector3(0,-1e5,0), orientation=new T.Quaternion()
 function grid(mesh){
   // Keep the original edge normals. Pack indices for visible tiles into one draw.
   const g=mesh.geometry,p=g.attributes.position,idx=g.index
   const m=Math.round(Math.sqrt(p.count))-1,tiles=[],span=m===330?22:16
   const v=new T.Vector3()
   for(let y=0;y<m;y+=span)for(let x=0;x<m;x+=span){
     const box=new T.Box3(),parts=[]
     for(let t=y;t<Math.min(m,y+span);t++){
       const start=(t*m+x)*6
       const row=idx.array.subarray(start,start+Math.min(m-x,span)*6)
       for(const k of row)box.expandByPoint(v.fromBufferAttribute(p,k))
       parts.push(...row)
     }
     if(box.max.y>-21)tiles.push({box,indices:new idx.array.constructor(parts),visible:false})
   }
   mesh.frustumCulled=false
   idx.setUsage(T.DynamicDrawUsage)
   jobs.push(()=>{
     let dirty=false
     for(const t of tiles){
       const now=frustum.intersectsBox(t.box)
       if(now!==t.visible){dirty=true;t.visible=now}
     }
     if(!dirty&&g.drawRange.count!==Infinity)return
     let n=0
     for(const t of tiles)if(t.visible){idx.array.set(t.indices,n);n+=t.indices.length}
     g.setDrawRange(0,n);mesh.visible=n>0
     idx.clearUpdateRanges()
     if(n){idx.addUpdateRange(0,n);idx.needsUpdate=true}
   })
 }
 // Do not split large batches into thousands of scene nodes. Cull each instance
 // in world space and only upload a new prefix when its membership changes.
 function output(mesh){
   mesh.frustumCulled=false
   const mat=mesh.instanceMatrix,col=mesh.instanceColor
   mat.setUsage(T.DynamicDrawUsage);col.setUsage(T.DynamicDrawUsage)
   const ids=new Int32Array(mat.count).fill(-1)
   let n=0,dirty=false
   return {
     put(i,matrices,colors){
       if(ids[n]!==i){
         dirty=true;ids[n]=i
         for(let j=0;j<16;j++)mat.array[n*16+j]=matrices[i*16+j]
         for(let j=0;j<3;j++)col.array[n*3+j]=colors[i*3+j]
       }
       n++
     },
     done(){
       mesh.count=n;mesh.visible=n>0
       if(dirty)for(const buf of [mat,col]){
         buf.clearUpdateRanges();buf.addUpdateRange(0,n*buf.itemSize);buf.needsUpdate=true
       }
       n=0;dirty=false
     }
   }
 }
 function pack(mesh){
   const g=mesh.geometry,boxes=[],mt=new T.Matrix4(),mm=mesh.instanceMatrix.array.slice(),cc=mesh.instanceColor.array.slice()
   g.computeBoundingBox()
   for(let i=0;i<mesh.count;i++){
     mesh.getMatrixAt(i,mt)
     const b=g.boundingBox.clone().applyMatrix4(mt)
     if(b.max.y<=-21)continue
     const t=mt.elements
     const cylinderRadius=Math.hypot(t[0],t[1],t[2])*(g.parameters?.radiusBottom||1)
     boxes.push({b,i,cylinderRadius,center:b.getCenter(new T.Vector3()),radius:b.getSize(new T.Vector3()).length()*.5})
   }
   if(!boxes.length){mesh.visible=false;return}
   if(mesh.count<8)return
   const full=output(mesh)
   let far
   const cylinder=g.type==='CylinderGeometry'&&g.parameters.radialSegments>16
   if(g===bevel||cylinder){
     const p=g.parameters
     const low=cylinder?new T.CylinderGeometry(p.radiusTop,p.radiusBottom,p.height,12):cube
     const proxy=new T.InstancedMesh(low,mesh.material,mesh.count)
     proxy.setColorAt(0,new T.Color())
     proxy.matrixAutoUpdate=false
     s.add(proxy)
     far=output(proxy)
   }
   jobs.push(cam=>{
     for(const {b,i,center,radius,cylinderRadius} of boxes)if(frustum.intersectsBox(b)){
       const limit=radius+(cylinder?cylinderRadius*44:55)
       const dst=far&&center.distanceToSquared(cam.position)>limit*limit?far:full
       dst.put(i,mm,cc)
     }
     full.done();far?.done()
   })
 }
 const solids=new Map()
 for(const mesh of s.children.slice()){
   if(!mesh.isInstancedMesh||mesh.material.transparent)continue
   mesh.matrixAutoUpdate=false
   const g=mesh.geometry
   if(g.userData.kind==='cliff')mesh.renderOrder=g.type==='PlaneGeometry'?12:10
   if(g.type!=='SphereGeometry'&&g.type!=='PlaneGeometry'){
     if(!solids.has(mesh.material)){
       const mat=mesh.material
       const m=new T.ShaderMaterial({defines:mat.defines,side:T.FrontSide,uniforms:mat.uniforms,vertexShader:mat.vertexShader,fragmentShader:mat.fragmentShader})
       solids.set(mat,m)
     }
     mesh.material=solids.get(mesh.material)
   }
   if(g.type==='PlaneGeometry'&&g.userData.kind==='cliff')grid(mesh)
   else pack(mesh)
 }
 batches.clear()
 return cam=>{
   cam.updateMatrixWorld()
   // Preserve a one-unit visibility margin. Walking a fraction of a unit
   // cannot reveal anything outside this padded frustum. Orientation and FOV
   // changes always recull immediately, including the skill camera handoff.
   if(cam.position.distanceToSquared(origin)>=1||!cam.quaternion.equals(orientation)||!cam.projectionMatrix.equals(oldProjection)){
     origin.copy(cam.position);orientation.copy(cam.quaternion);oldProjection.copy(cam.projectionMatrix)
     vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
     frustum.setFromProjectionMatrix(vp)
     for(const p of frustum.planes)p.constant+=1.01
     for(const job of jobs)job(cam)
   }
   sky.position.copy(cam.position)
   if(DEBUG)window.batchesNow=()=>s.children.filter(o=>o.visible&&o.isInstancedMesh&&(!o.frustumCulled||frustum.intersectsObject(o))).map(o=>[o.material.defines?Object.keys(o.material.defines)[0]:'lights',o.geometry===bevel?'bevel':o.geometry.type,o.count,Math.min(o.geometry.drawRange.count,(o.geometry.index||o.geometry.attributes.position).count)*o.count/3]).sort((a,b)=>b[3]-a[3])
   r.render(s,cam)
 }
})()
