import * as T from 'three';

// Radial shutter for brief, high-speed moves. The input is the already
// resolved colour buffer. HUD and damage numbers are drawn outside WebGL.
export function createVelocityPass(scene){
  const size=new T.Vector2(),point=new T.Vector3();
  let texture=null;
  const u={
    frame:{value:null},amount:{value:0},travel:{value:new T.Vector2()},
    pilot:{value:new T.Vector2()},enemy:{value:new T.Vector2()},aspect:{value:1}
  };
  const mat=new T.ShaderMaterial({
    transparent:true,blending:T.NoBlending,depthWrite:false,depthTest:false,
    uniforms:u,toneMapped:false,
    vertexShader:`
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }
    `,
    fragmentShader:`
      uniform sampler2D frame;
      uniform float amount,aspect;
      uniform vec2 travel,pilot,enemy;
      varying vec2 st;
      void main(){
        vec2 uv=st, delta=uv-vec2(.52,.53);
        vec2 fit=vec2(aspect,1.);
        // The two masks follow projected, animated positions, including
        // when the pilot strafes across the frame or switches to a jet.
        float protect=smoothstep(.138,.248,length((uv-pilot)*fit*vec2(1.,.71)));
        protect*=smoothstep(.105,.226,length((uv-enemy)*fit));
        float edge=smoothstep(.15,.64,length(delta*vec2(1.18,1.)));
        float gain=amount*edge*protect;
        vec3 c=texture2D(frame,uv).rgb;
        if(gain>.025){
          vec2 v=(delta*.071+travel)*gain;
          vec3 trail=c*1.68;
          for(int i=1;i<=7;i++){
            float q=float(i)/7.;
            vec3 sampleColor=texture2D(frame,uv-v*q).rgb;
            trail+=sampleColor*(1.2-.4*q);
          }
          c=mix(c,trail/8.48,.92*smoothstep(.02,.29,gain));
        }
        gl_FragColor=vec4(c,1.);
      }
    `
  });
  const plane=new T.Mesh(new T.PlaneGeometry(2,2),mat);
  plane.frustumCulled=false;plane.renderOrder=10000;plane.visible=false;
  scene.add(plane);
  plane.onBeforeRender=renderer=>{
    renderer.getDrawingBufferSize(size);
    if(texture===null||texture.image.width!==size.x||texture.image.height!==size.y){
      texture?.dispose();
      texture=new T.FramebufferTexture(size.x,size.y);
      texture.minFilter=texture.magFilter=T.LinearFilter;
      u.frame.value=texture;
    }
    renderer.copyFramebufferToTexture(texture);
  };
  function project(dest,camera,p,h){
    point.copy(p);point.y+=h;point.project(camera);
    if(point.z<0||point.z>1)dest.set(-3,-3);
    else dest.set(point.x*.5+.5,point.y*.5+.5);
  }
  return (game,hd)=>{
    const rig=game.rig,power=hd&&game.dynamic&&rig?Math.max(rig.boost,rig.impact*.46):0;
    plane.visible=power>.21&&!game.mission?.changing;
    if(!plane.visible)return;
    u.amount.value=T.MathUtils.smoothstep(power,.21,.96);
    u.aspect.value=game.camera.aspect;
    u.travel.value.set(.034*rig.strafe,.00094*game.vy);
    project(u.pilot.value,game.camera,game.pos,game.vehicle?1.05:2.41);
    if(game.tracking?.hp>0)project(u.enemy.value,game.camera,game.tracking.pos,2.18);
    else u.enemy.value.set(-3,-3);
  };
}
