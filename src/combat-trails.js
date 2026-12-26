import * as T from 'three';

const {sin,cos,hypot,max,min,random,exp}=Math;
const V=T.Vector3;
const clamp=(x,a=0,b=1)=>max(a,min(b,x));
const mount=[
  [.87,3.83,.92],[.61,2.82,.81],[1.12,3.2,1.13],[.69,2.89,.78],
  [.91,3.1,.86],[1.14,3.04,1.17],[.85,2.74,.81],[.85,2.74,.81],[.85,2.74,.81]
];
// One dynamic mesh for the engine plumes, machine cannon, arcing enemy
// ordnance and weapon trail. World depth still masks every strip.
function ribbonBatch(group){
  const count=2048;
  const geometry=new T.BufferGeometry();
  const attr=(key,n)=>{
    const a=new T.BufferAttribute(new Float32Array(count*n),n).setUsage(T.DynamicDrawUsage);
    geometry.setAttribute(key,a);
    return a;
  };
  const position=attr('position',3),tangent=attr('tangentLine',3),uv=attr('uv',2),info=attr('info',3);
  const indices=new T.BufferAttribute(new Uint16Array(count*3),1).setUsage(T.DynamicDrawUsage);
  geometry.setIndex(indices);
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    uniforms:{time:{value:0}},
    vertexShader:`
      attribute vec3 tangentLine,info;
      varying vec2 st;
      varying float kind,alpha;
      void main(){
        vec4 p=viewMatrix*vec4(position,1.);
        vec2 slope=(viewMatrix*vec4(tangentLine,0.)).xy;
        vec2 side=normalize(vec2(-slope.y,slope.x)+vec2(.00001));
        p.xy+=side*info.x*(uv.y*2.-1.);
        gl_Position=projectionMatrix*p;
        st=uv; kind=info.y; alpha=info.z;
      }
    `,
    fragmentShader:`
      varying vec2 st;
      varying float kind,alpha;
      uniform float time;
      void main(){
        float u=st.x, d=abs(st.y*2.-1.);
        float flare=exp(-5.*d*d),hot=exp(-45.*d*d);
        vec3 c;
        float a=alpha;
        if(kind<.5){
          float ripple=.92+.08*cos(42.*u-time*53.);
          float lobe=pow(max(.0,1.-u),.92);
          float tail=sin(22.*u-time*21.)*.035;
          float w=max(.14,1.-.69*u+tail);
          float x=d/w;
          vec3 plasma=mix(vec3(.035,.46,1.),vec3(.59,.14,.98),smoothstep(.12,.9,u));
          c=(.63*flare+exp(-5.*x*x))*plasma+exp(-19.*x*x)*vec3(.74,.91,1.18);
          a*=lobe*ripple*(1.-smoothstep(.75,1.,d));
        }else if(kind<2.5){
          vec3 tint=kind<1.5?vec3(.115,.65,1.):vec3(1.,.295,.055);
          c=tint*flare+.89*hot*vec3(1.,.94,.84);
          a*=pow(1.-u,.74)*smoothstep(0.,.032,u+.019);
        }else if(kind<3.5){
          float v=st.y;
          float flicker=.86+.14*sin(v*52.+u*8.+time*11.);
          c=mix(vec3(.97,.098,.015),vec3(1.,.77,.18),pow(v,3.));
          c+=vec3(1.,.98,.79)*exp(-pow(abs(v-.94)*23.,2.));
          a*=pow(1.-u,1.58)*flicker*smoothstep(0.,.48,v)*(1.-smoothstep(.955,1.,v));
        }else{
          c=vec3(.43,.76,1.)*exp(-3.*d*d);
          a*=pow(1.-u,1.53);
        }
        gl_FragColor=vec4(c,a);
      }`
  });
  mat.forceSinglePass=true;
  const mesh=new T.Mesh(geometry,mat);
  mesh.frustumCulled=false;mesh.renderOrder=8;mesh.visible=false;
  group.add(mesh);
  let n=0,k=0;
  function pair(a,b,d,width,t,kind,alpha,first){
    if(n>=count)return;
    if(!first){
      indices.array[k++]=n-2;indices.array[k++]=n-1;indices.array[k++]=n;
      indices.array[k++]=n;indices.array[k++]=n-1;indices.array[k++]=n+1;
    }
    for(let j=0;j<2;j++){
      const v=j?b:a;
      position.setXYZ(n,v.x,v.y,v.z);
      tangent.setXYZ(n,d.x,d.y,d.z);
      uv.setXY(n,t,j);
      info.setXYZ(n,width,kind,alpha);n++;
    }
  }
  function commit(time){
    mesh.visible=k>0;
    mat.uniforms.time.value=time;
    geometry.setDrawRange(0,k);
    if(k)for(const a of [indices,position,tangent,uv,info]){
      a.clearUpdateRanges();a.addUpdateRange(0,a===indices?k:n*a.itemSize);a.needsUpdate=true;
    }
    k=n=0;
  }
  return {pair,commit};
}

export function createTrails(group,glints,mist){
  const {pair,commit}=ribbonBatch(group);
  const cannon=[],edge=[];
  const jets=Array.from({length:4},()=>({origin:new V(),axis:new V(),turn:new V(),last:new V(),live:false}));
  const temp=new V(),dir=new V(),source=new V(),head=new V(),stem=new V(),tail=new V();
  function trace(start,end,hostile=false){
    if(cannon.length>=24)cannon.shift();
    cannon.push({start:start.clone(),end:end.clone(),hostile,time:0,life:hostile?.17:.134});
    const flash=hostile?0xff7435:0x40c5ff;
    glints.add(2,start,flash,2,2,.112,0,0,0,.83,0,-.54);
    glints.add(2,end,flash,1.79,1.79,.16,0,0,0,.74,0,-.33);
  }
  function crossfire(g,dt){
    let live=0;
    for(const b of cannon){
      const t=(b.time+=dt)/b.life;
      if(t>=1)continue;
      cannon[live++]=b;
      dir.subVectors(b.start,b.end);
      const progress=min(1,t*3.9);
      for(let i=0;i<=6;i++){
        const u=i/6;
        temp.lerpVectors(b.start,b.end,progress*(1-u*(1-.95*t*t)));
        pair(temp,temp,dir,(b.hostile?.249:.18)*(1.2-.56*t),u,b.hostile?2:1,1.73*(1-t),i===0);
      }
      if(t<.26){
        temp.lerpVectors(b.start,b.end,progress);
        glints.add(2,temp,b.hostile?0xff9c3f:0x5cceff,1.12,1.12,.073,0,0,0,1);
      }
    }
    cannon.length=live;
    for(const b of g.incoming){
      if(b.time<0)continue;
      const progress=clamp(b.time/b.duration),width=.18+.075*progress;
      for(let i=0;i<=13;i++){
        const u=i/13,t=max(0,progress-u*.31/b.duration);
        temp.lerpVectors(b.start,b.end,t).addScaledVector(b.curve,4*t*(1-t));
        dir.subVectors(b.end,b.start).addScaledVector(b.curve,4-8*t);
        pair(temp,temp,dir,width,u,2,1.21*(t>0?1:0),i===0);
      }
      glints.add(2,b.pos,0xff8324,1.74,1.74,.065,0,0,0,1.21,0,-.38);
      if(random()<.53)mist.add(0,b.pos,0xe1d3b9,.24,.26,.51,0,.5,0,.47,0,3.4);
    }
  }
  function blade(g){
    const sword=g.model.blade,q=g.pose.skill||g.pose.attack;
    if(sword?.visible&&q>.21&&q<(g.special?.67:.75)){
      sword.updateWorldMatrix(true,false);
      // Sample two real points on the cutting edge in world coordinates.
      stem.set(.08,2.87,0).applyMatrix4(sword.matrixWorld);
      head.set(.2,6.36,0).applyMatrix4(sword.matrixWorld);
      if(!edge.length||head.distanceToSquared(edge[0].tip)>.00045){
        const sample=edge.length>=18?edge.pop():{tip:new V(),grip:new V()};
        sample.tip.copy(head);sample.grip.copy(stem);sample.at=g.elapsed;edge.unshift(sample);
      }
    }
    const length=g.special?.238:.162;
    while(edge.length&&g.elapsed-edge[edge.length-1].at>=length)edge.pop();
    dir.set(0,0,1);
    for(let i=0;i<edge.length;i++){
      const p=edge[i];
      pair(p.grip,p.tip,dir,0,(g.elapsed-p.at)/length,3,1.15,i===0);
    }
  }
  function exhaust(g,dt){
    const {pose:p,flight,root,vel}=g;
    const speed=hypot(vel.x,vel.z),q=p.skill;
    const thrust=max(g.dash>0?1:0,g.lifting?.84:0,flight?.54+.46*p.boost:0,
      p.boost*clamp(speed/11),g.special&&q>.06&&q<.42?sin((q-.06)/.36*Math.PI):0);
    const power=clamp(max(thrust,g.rig.boost*.77));
    if(power<.052||p.morph>.065&&p.morph<.945||g.mission?.changing){
      for(const j of jets)j.live=false;
      return;
    }
    const [x,y,z]=mount[g.id]??mount[6],nozzles=flight&&g.model.nozzles;
    const count=nozzles?nozzles.length:2;
    const len=flight?4.9+4.6*power:2.25+4.2*power;
    for(let i=0;i<count;i++){
      const j=jets[i],sign=nozzles?(i<2?-1:1):i?1:-1;
      if(nozzles)nozzles[i].getWorldPosition(j.origin);
      else if(g.model.back&&!g.alt){
        g.model.back.updateWorldMatrix(true,false);
        j.origin.set(1.31*sign,1.77,1.38).applyMatrix4(g.model.back.matrixWorld);
      }
      else{
        j.origin.set(sign*x,g.vehicle?.83:y+.068*sin(g.elapsed*14),g.vehicle?1.97:z);
        j.origin.applyQuaternion(root.quaternion).add(g.pos);
      }
      const side=.14*sign;
      source.set(side,flight?-.07:g.lifting?-.93:g.vehicle?-.025:-.25,1);
      source.applyQuaternion(root.quaternion);
      if(speed>2||g.lifting){
        temp.set(-vel.x,-max(0,g.vy),-vel.z).normalize();
        source.lerp(temp,flight?.34:.56);
      }
      source.normalize();
      if(!j.live||j.last.distanceToSquared(j.origin)>12){
        j.axis.copy(source);j.turn.copy(source);j.live=true;
      }
      j.last.copy(j.origin);
      j.axis.lerp(source,1-exp(-dt*24));
      j.turn.lerp(j.axis,1-exp(-dt*8));
      const length=len*(.975+.046*sin(i*2+g.elapsed*53));
      const width=(flight?.49:.63)*(.69+.31*power);
      for(let band=0;band<2;band++){
        const r=band?length*1.35:length;
        for(let m=0;m<=13;m++){
          const u=m/13;
          dir.lerpVectors(j.axis,j.turn,u);
          temp.copy(j.origin).addScaledVector(dir,r*u);
          temp.x+=cos(g.yaw)*side*u*u*r*.62;
          temp.z-=sin(g.yaw)*side*u*u*r*.62;
          temp.y=max(.075,temp.y+.17*u*u);
          if(band)temp.y+=u*sign*.32;
          pair(temp,temp,dir,band?.038:width*(.88+.35*sin(u*3)),u,band?4:0,power*(band?.96:1.15),m===0);
        }
      }
      glints.add(2,j.origin,0x2376ff,1.59,1.59,.068,0,0,0,.82*power,0,-.43);
      if(random()<.66){
        const v=13+19*random();
        tail.copy(j.origin).addScaledVector(j.axis,random()*length*.61);
        glints.add(1,tail,i%2?0x63eaff:0x99acff,.4+random()*1.27,.052,.15+random()*.14,
          j.axis.x*v+random()*5-2.5,j.axis.y*v+random()*3,j.axis.z*v+random()*4-2,power*1.6,4,-.58);
      }
      if(!flight&&g.pos.y<.43&&random()<.46*power){
        temp.copy(j.origin).addScaledVector(j.axis,1.2);temp.y=.17;
        mist.add(0,temp,0xd3b28a,1.62,1.14,.43,j.axis.x*6,.67,j.axis.z*6,.57,0,2.15);
      }
    }
  }
  function step(g,dt){
    crossfire(g,dt);blade(g);exhaust(g,dt);commit(g.elapsed);
  }
  function clear(){
    cannon.length=edge.length=0;for(const j of jets)j.live=false;commit(0);
  }
  return {step,trace,clear};
}
