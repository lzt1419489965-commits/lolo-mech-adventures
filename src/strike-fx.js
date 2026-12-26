import * as T from 'three';

const {PI, sin, cos, min, max, random} = Math;
const TAU=PI*2, v=new T.Vector3(), head=new T.Vector3();
const blue=0x59caff, white=0xc4fbff;

// UV sheet swept through world space. Blade edges, shock fronts and vertical
// flares test against the depth buffer, including the warrior's own armour.
function waveMaterial() {
  return new T.ShaderMaterial({
    transparent:true, depthWrite:false, side:T.DoubleSide, forceSinglePass:true,
    uniforms:{
      hue:{value:new T.Color()},age:{value:0},kind:{value:0},
      reach:{value:1},height:{value:1},seed:{value:0}
    },
    vertexShader:`
      uniform float age,kind,reach,height,seed;
      varying vec2 st;
      const float tau = 6.28318530718;
      void main(){
        st=uv;
        float u=uv.x,v=uv.y;
        float a=u*tau;
        float t=1.-pow(1.-age,2.65);
        float r,y;
        vec3 p;
        if(kind<.5){
          // The crest crosses the ground, carrying a thin fan of rays.
          r=reach*(.12+.88*t)-v*min(1.15,reach*.105);
          y=.061+height*(.12+.88*(1.-t))*v+
            .035*sin(a*12.+seed)*v;
          p=vec3(sin(a)*r,y,-cos(a)*r);
        }else if(kind<1.5){
          // Taper the ends of a crescent to a point.
          float sweep=smoothstep(.0,.30,age);
          a=(u-.5)*2.75*sweep;
          float taper=sin(u*3.14159265);
          r=reach*(.73+.34*t)-height*v*taper;
          p=vec3(sin(a)*r,.14*v,-cos(a)*r+.26*reach);
        }else if(kind<2.5){
          // The cylinder is fluted to break up the silhouette of light.
          float flare=sin(a*7.+seed+age*3.)*.13+cos(13.*a-seed)*.1;
          r=reach*(.44+.47*t+v*(flare+.19));
          y=v*height*(.36+.64*t);
          p=vec3(sin(a)*r,y,-cos(a)*r);
        }else{
          // A pair of rising rings follows a levelling or charging pilot.
          r=reach*(.84+.17*sin(3.14159265*age))-.27*v;
          y=height*age+.175*sin(a*2.+age*6.+seed)+.17*v;
          p=vec3(sin(a)*r,y,-cos(a)*r);
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader:`
      varying vec2 st;
      uniform float age,kind,reach,height,seed;
      uniform vec3 hue;
      float line(float p,float width){return exp(-abs(p)*width);}
      void main(){
        float u=st.x,v=st.y;
        float a=u*6.2831853;
        float noise=sin(a*27.+seed)+.51*sin(a*46.+.14*seed)+.27*cos(a*77.+age*2.);
        float rays=pow(clamp(noise*.32+.53,.0,1.),3.);
        float fade=1.-smoothstep(.21,1.,age);
        float core, alpha;
        if(kind<.5){
          core=line(v-.12,28.)+.3*line(v-.31,43.);
          alpha=(.74*core+.53*line(v-.13,4.)+.69*rays*(1.-v))*fade;
        }else if(kind<1.5){
          float n=noise*.055*v;
          core=line(v-.21+n*.42,15.)+.5*line(v-.36,32.);
          alpha=(core+.88*line(v-.24,3.9)+.34*line(v-.73+n,23.)+
            .23*line(v-.51+.15*n,42.))*fade;
          alpha*=smoothstep(.0,.16,u)*(1.-smoothstep(.86,1.,u));
        }else if(kind<2.5){
          core=pow(rays,4.)*.88;
          alpha=(.11+.58*rays+.34*core)*pow(1.-v,1.5)*fade;
        }else{
          core=line(v-.57,12.);
          alpha=(core+.54*line(v-.45,4.5))*fade;
        }
        vec3 color=mix(hue,vec3(1.),min(1.,core*1.5+.07));
        gl_FragColor=vec4(color,min(.99,alpha));
      }
    `
  });
}

export function createStrikeFX(group,glints,mist,flash,borrow) {
  const geometry=new T.PlaneGeometry(1,1,112,2);
  const pool=[],streams=[];
  function sheet(kind,at,hex,duration,radius,h,yaw=0,pitch=0,roll=0,follow=null) {
    const m=borrow(pool,geometry,waveMaterial,18,hex);
    const u=m.material.uniforms;
    m.renderOrder=7;
    m.position.copy(at);
    m.rotation.set(pitch,yaw,roll,'YXZ');
    u.kind.value=kind;u.reach.value=radius;u.height.value=h;u.seed.value=random()*12;
    m.userData.life=duration;m.userData.follow=follow;
  }

  function contact(pos,hex,strong,side=1) {
    const scale=strong?1.27:.89;
    // Three short, intersecting glints stay centred on the contact point.
    for (const a of [.44,-1.13,.05]) {
      const p=glints.add(4,pos,hex,(a===.05?4.1:2.63)*scale,.094*scale,.14,0,0,0,1,0,-.68);
      p.angle=a*side;p.spin=0;
    }
    glints.add(2,pos,0xfffcda,1.47*scale,1.47*scale,.109,0,0,0,.9,0,-.49);
    flash(pos,hex,strong?12:7);
  }
  function absorb(origin,game,upgrade) {
    if(streams.length>=14)streams.shift();
    const side=sin(origin.x*13+origin.z*7);
    const start=origin.clone();
    const delay=.145+.059*(streams.length%6);
    streams.push({start,game,upgrade,time:-delay,bend:(side<0?-1:1)*(.9+Math.abs(side)),
      life:.42+.045*min(6,start.distanceTo(game.pos))+.075*side});
    glints.add(2,start,blue,1.6,1.6,.26,0,.44,0,.64,0,.28);
    for(let i=0;i<9;i++){
      const a=TAU*i/9;
      glints.add(2,start,white,.43,.43,.43,cos(a)*2.6,2.3+random()*4,sin(a)*2.6,1.43,8,-.3);
    }
  }
  function streamStep(s,dt) {
    const {start,game,upgrade,bend,life}=s;
    const t=min(1,(s.time+=dt)/life);
    if(t<0)return true;
    const h=game.id===0?3.65:2.76;
    head.copy(game.pos);head.y+=h*(1-game.pose.morph*.68);
    const sx=cos(game.view)*bend, sz=-sin(game.view)*bend;
    for(let i=0;i<6;i++){
      const p=max(0,t-i*.028), arc=sin(p*PI);
      v.lerpVectors(start,head,p*p*(1.93-.93*p));
      v.x+=sx*arc;
      v.z+=sz*arc;
      v.y+=(2.2+.44*Math.abs(bend))*arc;
      const w=i===0?.71:.58-.078*i;
      glints.add(2,v,i===0?white:0x128aff,w,w,.054,0,.28,0,.83,0,-.68);
      if(i===0){
        glints.add(2,v,0x104fff,1.71,1.71,.063,0,0,0,.52,0,-.4);
        if(random()<.56)glints.add(2,v,blue,.46,.46,.22,random()*3-1.5,2.3,random()*3-1.5,1.6,2,-.75);
      }
    }
    if(t<1)return true;
    flash(head,blue,upgrade?21:7);
    glints.add(2,head,blue,upgrade?4:2,upgrade?4:2,.29,0,0,0,.88,0,.4);
    if(upgrade){
      sheet(2,game.pos,blue,.8,1.8,7.9,0,0,0,game.pos);
      sheet(3,game.pos,white,.63,2.6,5.8,0,0,0,game.pos);
      sheet(3,game.pos,blue,.91,2.35,5.7,0,0,0,game.pos);
      for(let i=0;i<28;i++){
        const a=TAU*i/28;
        v.set(game.pos.x+cos(a)*1.97,game.pos.y+.2,game.pos.z+sin(a)*1.97);
        glints.add(1,v,blue,.38+random()*1.4,.072,.34+random()*.52,cos(a),5+random()*6,sin(a),1.5,1,.18);
      }
    }
    return false;
  }

  function charge(pos,hex,heavy) {
    sheet(3,pos,hex,.39,heavy?3.1:2.36,4.9,0,0,0,pos);
    sheet(2,pos,hex,.45,2.45,5.1,0,0,0,pos);
    for(let j=0;j<29;j++){
      const a=j*TAU/29,x=cos(a),z=sin(a),r=2.5+random();
      v.set(pos.x+x*r,pos.y+.21+random()*.6,pos.z+z*r);
      glints.add(1,v,hex,.84,.072,.26+random()*.2,-x*6,5+random()*9,-z*6,1.1,4,-.64);
    }
  }
  function release(pos,yaw,style,hex,r) {
    const earth=style==='earth', tide=style==='tide', heavy=earth||style==='thunder';
    const hot=style==='fire',frost=style==='ice';
    const color=tide?0x55caff:hex;
    // Two fronts expand at different speeds. The centre flashes first.
    sheet(0,pos,color,heavy?.78:.63,r,heavy?3.8:2);
    sheet(0,pos,tide?0xffaaf9:color,.51,r*.8,1.59);
    if(heavy||tide){
      sheet(2,pos,color,.68,2.7,tide?15:10.4);
      sheet(2,pos,tide?0xd6f7ff:0xffcb4d,.49,1.29,12.8);
    }else if(hot) {
      v.copy(pos);v.y+=.81;
      sheet(1,v,0xff6b15,.39,r*.83,2.05,yaw,.43,-.86);
      sheet(1,v,0xffba35,.35,r*.86,.87,yaw,.36,-.93);
      sheet(2,pos,0xff7024,.46,2.2,6.8);
    }else{
      v.copy(pos);v.y+=2.25;
      const count=style==='claw'?3:2;
      for(let j=0;j<count;j++) {
        const s=j%2?1:-1;
        if(count===3)v.y=1.61+j*.81;
        sheet(1,v,color,.36+j*.057,r*(.72+.05*j),count===3?.94:1.35,yaw+(count===3?0:s*.61),
          count===3?.07:s*.033,count===3?-.34:s*(frost?.44:.18));
      }
    }
    v.copy(pos);v.y+=1.2;
    flash(v,color,30);
    glints.add(2,v,color,6,3.5,.25,0,.3,0,.87,0,.38);
    // Thin radial streaks follow the ground, taller splashes climb out of it.
    const n=heavy?46:78;
    for(let j=0;j<n;j++) {
      const a=(j+random())*TAU/n,x=cos(a),z=sin(a),speed=r*(.68+random()*1.6);
      v.set(pos.x+x*.62,.17+random()*.4,pos.z+z*.62);
      glints.add(1,v,j%5?color:0xfff4dd,.49+random()*1.56,.048+random()*.079,.29+random()*.4,
        x*speed,tide?random()*13:random()*6.2,z*speed,1.42,14,-.5);
      if(j%3===0&&!heavy){
        const size=.92+random()*1.08;
        mist.add(0,v,tide||frost?0x9cd6f7:hot?0xd18137:0x977067,size*1.8,size,.49+random()*.37,
          x*speed*.84,random()*3.6,z*speed*.84,.52,2,1.66);
      }
      if(tide&&j%2===0)glints.add(2,v,white,.52,.52,.74,x*speed*.74,random()*9,z*speed*.74,1.35,15,.3);
    }
  }
  function update(dt) {
    for(const m of pool)if(m.visible){
      const d=m.userData,t=(d.age+=dt)/d.life;
      if(d.follow)m.position.copy(d.follow);
      if(t>=1){m.visible=false;d.follow=null}
      else m.material.uniforms.age.value=t;
    }
    if(dt>0)for(let i=streams.length-1;i>=0;i--)if(!streamStep(streams[i],dt))streams.splice(i,1);
  }
  function clear(){
    for(const m of pool){m.visible=false;m.userData.follow=null}
    streams.length=0;
  }
  return {contact,absorb,charge,release,update,clear};
}
