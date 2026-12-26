const pi=Math.PI,rot=V(0,1,0),right=V(-1,0,0),dir=V(0,0,1),form='robot',ultimate={cooldown:0},ground=()=>.008
const r=new T.WebGLRenderer({canvas:$('compare'),antialias:true}),c=new T.OrthographicCamera(-2.94,2.94,3.48,-.56,.1,100)
r.setSize(2400,824,false);s.background=new T.Color(0x233746)
s.add(new T.HemisphereLight(0xfffafa,0xbdeaff,2.1))
let light=new T.DirectionalLight(0xffe7c9,2.4);light.position.set(-5,7,4);s.add(light)
let grid=new T.GridHelper(20,40,0x85e5da,0x48677d);grid.position.y=.008;s.add(grid)
let old=hero.clone(),parts={};s.add(old);old.traverse(q=>{if(q.name)parts[q.name]=q})
let gait=createGait(),t=0,distance=0,go=true,paused=false,prev=performance.now()
pos.set(0,.008,100)
function update(dt){
 const speed=+$('gear').value
 const ds=go?dt*speed:0
 distance+=ds;t+=dt;pos.z+=ds;old.position.copy(pos)
 sampleTransform(duration)
 const swing=gait.update(dt,speed===10,speed===1.6)
 const wave=go?Math.sin(distance*2.25):0
 old.children[0].position.y=-asset[0]*scale+.024*Math.sin(t*2)+.075*Math.abs(wave)
 parts['腰轴'].rotation.y=-wave*.07
 bones['腰轴'].rotateY(-swing*.07)
 for(let sign of [-1,1]){
   let k=sign>0?'左':'右'
   parts[k+'髋关节'].rotation.x=-wave*sign*.57
   parts[k+'膝关节'].rotation.x=go?Math.max(0,sign*Math.cos(distance*2.25))*.79:0
   parts[k+'肩关节'].rotation.x=wave*sign*.28
   bones[k+'肩关节'].rotateX(swing*sign*(speed===1.6?.155:.265))
 }
}
function render(){
 c.position.set(0,1.52,9).applyAxisAngle(rot,+$('angle').value).add(pos);c.lookAt(pos)
 grid.position.z=Math.round(pos.z)
 r.setScissorTest(true)
 for(let i=0;i<2;i++){old.visible=i===0;hero.visible=i===1;r.setViewport(i*1200,0,1200,824);r.setScissor(i*1200,0,1200,824);r.render(s,c)}
}
function run(dt){while(dt>1e-8){let u=Math.min(dt,1/120);update(u);dt-=u}render()}
function pause(on){paused=on;$('freeze').textContent=on?'继续':'暂停'}
$('halt').onclick=()=>{$('halt').textContent=(go=!go)?'停步':'起步'}
$('freeze').onclick=()=>pause(!paused)
$('one').onclick=()=>{pause(true);run(.04)}
$('angle').onchange=render
function frame(now){if(!paused)run(Math.min(.1,(now-prev)/1000)*+$('rate').value);prev=now;requestAnimationFrame(frame)}
update(0);requestAnimationFrame(frame)

