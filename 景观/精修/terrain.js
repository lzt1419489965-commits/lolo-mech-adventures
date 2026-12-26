// Eroded ridges, broken lava shelves and the approach road.
function field(x0,z0,W,H,m,h){
let g=new T.PlaneGeometry(W,H,m,m).rotateX(-pi/2),p=g.attributes.position;
for(let i=0;i<p.count;i++){
let x=x0+p.getX(i),z=z0+p.getZ(i),y=h(x,z);
let f=smooth(-16,25,y);
p.setXYZ(i,x+f*4*(fb(x*.037,z*.06)-.5),y,z+f*4.5*(fb(z*.048,x*.06)-.5))}
g.computeVertexNormals();g.userData.kind='cliff';put(g,0x785653,0,0,0,1,1,1)}
function hill(x,z){
const rad=hyp(x,z),noise=fb(x*.022,z*.019),rid=abs(fb(x*.014+34,z*.014)-.53);
let H=(27+noise*125-84*rid+19*S(x*.041+z*.008))*smooth(75,202,rad);
let mesa=1-smooth(17,62,hyp((x-116)*.8,z+38));
H=Math.max(H,mesa*65+17*noise);
let erode=fb(x*.067,z*.075,4);
H=H*(.85+.4*erode)+.9*S(H*.72)+2*erode;
let channel=abs(x-5*S(z*.033));
if(z>102)H*=smooth(11,52,channel)*.76;
let river=abs(fb(x*.019,z*.017,3)-.48);
let shelf=(11+12*noise)*smooth(.035,.16,river)*smooth(35,74,rad);
if(z>90)shelf=Math.max(shelf,(18+16*(noise-.42))*smooth(85,119,z)*smooth(5.8,16,abs(x)));
if(z>110&&z<300)H=Math.max(H,smooth(9,41,abs(x))*(12+39*noise)*smooth(115,167,z));
for(let [u,v] of [[-83,25],[78,42],[0,-94]]){let f=smooth(18,39,hyp(x-u,z-v));shelf*=f;H*=f}
H*=1-.52*smooth(30,88,-x)*(1-smooth(0,80,z));return -24+Math.max(H,shelf)+2.1*(erode-.5)}
field(0,0,770,770,330,hill);
field(0,115,108,68,112,(x,z)=>-19+smooth(84,109,z)*(14.4+6*fb(x*.13,z*.09)+4.6*smooth(10,20,abs(x)))+1.7*(fb(x*.58,z*.41)-.5));
function roughRock(seed,detail=2){
let g=new T.IcosahedronGeometry(1,detail),p=g.attributes.position;
for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i),w=.77+.41*fb(9*x+seed+y*1.3,6*z+seed,3);
p.setXYZ(i,x*w+.08*y,Math.sign(y)*Math.pow(abs(y),.67)*w,z*w+.1*y)}
g.computeVertexNormals();g.userData.kind='cliff';return g}
const stones=[roughRock(22),roughRock(57),roughRock(89,1),roughRock(26,1)],rock=stones[0],rockPalette=[0x74514e,0x583e44,0x482f39,0x8a635a,0x74555b,0x553f46];
function boulder(x,y,z,w,h,d,i){put(stones[i%4],rockPalette[i%6],x,y,z,w,h,d,rnd()*6,rnd()*.6-.3,rnd()*.28)}
for(let i=0;i<1400;i++){
let x=rnd()*430-215,z=rnd()*470-180,w=.35+6*rnd()**2;
if(hyp(x,z)<44||z>0&&abs(x)<w+9||[[-83,25],[78,42],[0,-94]].some(([a,b])=>hyp(x-a,z-b)<18+w))continue;
boulder(x,hill(x,z)-.55*w-1.3,z,w,w*(.42+rnd()*.91),w*.82,i)}
for(let d of [-1,1])for(let i=0;i<190;i++){
let x=(8.2+24*rnd())*d,z=89+rnd()*51,w=.15+3.6*rnd()**3;
let y=-19+smooth(84,109,z)*(14.4+6*fb(x*.13,z*.09)+4.6*smooth(10,20,abs(x)));
if(abs(x)<8+w*.75)continue;boulder(x,y,z,w,w*(.6+rnd()),w*.84,i)}
for(let [x,y,z,w,h] of [[-11,.5,99,2.6,2.3],[-14,1,101,3,3.2],[12,.4,100,2.4,2.5],[17,1,98,2,4],[-17,0,92,3,3],[11,-.1,103,1.1,1.6]])boulder(x,y,z,w,h,w,2);
for(let i=0;i<36;i++){
let a=rnd()*2*pi,R=45+rnd()*45,x=R*S(a),z=R*C(a);glow(x,-18,z,22,'#ff5815',.37)}



