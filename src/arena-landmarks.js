import * as T from 'three';

// Original desert relay installations. All large solids sit beyond the
// playable radius. Low instrument cases share the existing rock footprints.
export function createRelays(scene,rocks){
  const group=new T.Group();
  const {sin,cos,PI}=Math;
  const alloy=0x677385,panel=0xc4c6c4,trim=0x353e50,orange=0xd9753f,blue=0x8df8ff;
  const solid=[],lit=[],p=new T.Object3D();
  const box=(x,y,z,w,h,d,color,yaw=0,tilt=0,glow=false)=>{
    p.position.set(x,y,z);p.scale.set(w,h,d);p.rotation.set(0,yaw,tilt,'YXZ');p.updateMatrix();
    (glow?lit:solid).push([p.matrix.clone(),new T.Color(color)]);
  };
  function station(a,scale,tilt){
    const sx=sin(a),sz=-cos(a),r=187;
    const part=(x,y,z,w,h,d,color,lean=0,glow=false)=>{
      box(sx*r+(x*cos(a)-z*sin(a))*scale,y*scale,sz*r+(x*sin(a)+z*cos(a))*scale,
        w*scale,h*scale,d*scale,color,-a,lean,glow);
    };
    part(0,1,0,35,7.5,18,trim);
    part(0,6,0,28,4,16,alloy);
    part(-1,9,-1,20,3,13,panel);
    part(0,10,7,13,3.2,1.6,trim);
    part(0,10,8,12,.42,.35,blue,0,true);
    // Paired A-frame supports, a segmented heat exchanger and an antenna.
    for(const s of [-1,1]){
      part(s*7,19,0,3.1,23,6,panel,s*.235);
      part(s*7.9,19,3.2,1.09,24,1.62,trim,s*.235);
      part(s*6,23,4.12,.42,7.7,.5,blue,s*.235,true);
      part(s*8,11.8,1,5.1,6,9,alloy);
      part(s*8,13,5.8,5.4,.89,.7,orange);
      part(s*15,3,7,3.7,7.7,5.1,panel);
    }
    part(0,27,0,13.7,2,6.9,trim);
    part(0,29,0,9,3.4,5.6,alloy);
    part(0,32,0,6,3,5.4,panel);
    for(let j=0;j<5;j++)part(0,27+j*1.19,3.02,5.6,.48,.49,trim);
    part(0,39,0,2.72,14,3.7,trim,tilt);
    part(0,44,0,1.5,19,1.65,panel,tilt);
    part(-tilt*13,52.78,.5,1.65,.7,1.52,0xff874d,0,true);
    for(let j=0;j<4;j++){
      const x=-27-6.3*j,level=4+(j%3)*2.1;
      part(x,level*.5,0,5,level,9,j%2?panel:trim);
      part(x,level,0,5.6,1,9.37,alloy);
      part(x,level-.42,4.57,3,.42,.3,blue,0,true);
    }
  }
  for(const [a,size,lean] of [[-.52,.98,.085],[.68,.85,-.16],[1.94,1.43,-.07],[2.88,1,.14],[-2.31,.83,-.1],[-1.47,.93,.04]]){
    station(a,size,lean);
  }
  // Elevate the transit line on piers. The open centre windows frame
  // distant mountains and make lateral parallax visible at flight speed.
  const steps=40;
  const span=i=>i>=2&&i<=6||i>=11&&i<=15||i>=19&&i<=24||i>=28&&i<=31||i>=34&&i<=37;
  for(let i=0;i<steps;i++){
    if(!span(i))continue;
    const a=i*PI*2/steps,x=sin(a)*179,z=-cos(a)*179,h=8.1;
    box(x,h,z,28.7,1.94,4.2,trim,-a);
    box(x,h+1.3,z,28.7,.81,4.8,panel,-a);
    box(x,h+.5,z,28.1,.26,4.51,orange,-a);
    for(const s of [-1,1]){
      const u=x+cos(a)*10.2*s,v=z+sin(a)*10.2*s;
      box(u,h*.45,v,2.63,h+1.8,3.37,alloy,-a,s*.23);
      box(u,h+.22,v,1.35,.6,4.4,blue,-a,0,true);
      box(u+cos(a)*s,1,v+sin(a)*s,4.7,3.8,5.8,trim,-a);
      if(!span(i+s)){
        const ex=x+cos(a)*12.4*s,ez=z+sin(a)*12.4*s;
        box(ex,4.3,ez,9.5,10.1,8.3,trim,-a);
        box(ex,9.2,ez,10.7,2.6,9.2,panel,-a);
        box(ex,11.6,ez,6.5,2.4,6.9,alloy,-a);
        box(ex,11.18,ez,6.61,.57,7.02,blue,-a,0,true);
        box(ex,14.9,ez,.38,6,.4,panel,-a);
      }
    }
  }
  for(const [index,stone] of rocks.entries()){
    if(index>1&&index%4!==1)continue;
    const {x,z,r}=stone,a=Math.atan2(-x,-z);
    for(const s of [-1,1]){
      const u=x+(sin(a)*.83+cos(a)*s*.28)*r,v=z+(cos(a)*.83-sin(a)*s*.28)*r;
      const h=r*(s===1?.38:.49);
      box(u,h*.5,v,.48*r,h,.38*r,trim,a);
      box(u,h*.89,v,.5*r,.076*r,.4*r,panel,a);
      box(u,h*.6,v,.18*r,.034*r,.391*r,blue,a,0,true);
    }
  }
  const cube=new T.BoxGeometry();
  function batch(data,mat){
    const mesh=new T.InstancedMesh(cube,mat,data.length);
    for(let i=0;i<data.length;i++){
      mesh.setMatrixAt(i,data[i][0]);mesh.setColorAt(i,data[i][1]);
    }
    mesh.receiveShadow=true;
    group.add(mesh);return mesh;
  }
  batch(solid,new T.MeshLambertMaterial({color:0xffffff}));
  batch(lit,new T.MeshBasicMaterial({color:0xffffff,fog:false}));
  group.visible=false;scene.add(group);return group;
}
