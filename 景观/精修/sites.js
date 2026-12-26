function pier(x,z,R){
ring(steel,x,-10,z,R*.67,23,1.36,24);band(x,z,.31,R*.96,2.1,42);ring(ink,x,1.9,z,R,1.8,1.04,48);
ring(gold,x,2.85,z,R*1.04,.2);ring(iron,x,3.26,z,R*1.04,.66);ring(road,x,3.6,z,R,.04);
torus(brass,x,3.65,z,R*.97,.09);
radial(32,x,z,R,(X,Z,a,i)=>{box(steel,X,2.1,Z,.86,2.72,1.61,a);box(i%2?lit:violet,X,3.65,Z,1.5,.1,.38,a);if(i%4===0)glow(X,3.72,Z,2.5,blue,.29)})}
for(let [x,z,R] of [[-83,25,20],[78,42,21],[0,-94,18]])pier(x,z,R);
function hangar(x,z,W=1){
for(let d of [-1,1]){
armor(steel,x+d*5.49,8.04,z,1.26,9,12.2);armor(iron,x+d*5.38,8.04,z+6.2,1.37,8.71,.88);
armor(gold,x+d*4.85,6.92,z+6.76,.38,6.33,.49);
beam(brass,x+4.85*d,9.41,z+6.76,x+3.2*d,11.12,z+6.76,.51,.49);
beam(steel,x+4.39*d,9.05,z+6.54,x+2.54*d,10.93,z+6.54,.58,.45);
box(white,x+d*4.59,6.56,z+6.76,.1,5,.22);
for(let j=0;j<6;j++)box(j%2?ink:gold,x+d*5.58,4.21+j*.56,z+6.74,.75,.43,.33,0,.23);
box(ink,x+d*6.08,8.48,z+4,.36,8.6,6);
for(let i=0;i<5;i++){
let f=z-4+i*2.2;
box(iron,x+4.76*d,7.13,f,.57,7,.47);
box(gold,x+4.42*d,5.23,f,.15,2.5,.38);
box(blue,x+4.44*d,8.51,f,.18,1.2,.16);
beam(iron,x+4.7*d,8.2,f,x+2*d,10.75,f,.42,.47);
box(lit,x+3.64*d,3.71,f,.09,.024,2)}
}
armor(steel,x,12.11,z,12.46,2.71,12.12);
box(ink,x,7.4,z-5.82,10.47,8,.36);
box(ink,x,11.7,z+6.2,10.6,1.28,.7);
for(let i=0;i<5;i++){box(ink,x,10.75,z-4+i*2.2,6.32,.42,.53);box(white,x,10.5,z-4+i*2.2,3.5,.1,.32)}
for(let d of [-1,1]){
box(blue,x+d*3.58,11.82,z+6.59,2.51,.34,.09);
for(let j=0;j<3;j++)box(lit,x+d*(1.4+j*.24),11.78,z+6.57,.12,.54,.09);
glow(x+3.4*d,11.67,z+6.7,2.82,blue,.4)}
armor(iron,x,7,z-5.4,6.3,6.82,.2);box(ink,x,7,z-5.16,.2,6.38,.21);box(blue,x,7,z-5,.12,4.1,.09);
crate(x+2.5,3.66,z+2.8,1.38);crate(x-3,3.66,z,1.97);crate(x-2.21,3.66,z+2.44,1.42);
for(let j=0;j<3;j++)box(ink,x-3.5+j*3.5,13.51,z,2.8,.41,8)}
for(let x of [71.68,84.32]){hangar(x,35);landing(x,4.32,47.2,5.67)}
stack(78,30,4,2.24,14);
for(let d of [-1,1]){
stack(78+15*d,39,3.6,1.5,8);crate(78+d*14,3.65,46,1.56);
box(steel,78+d*11,4,53,1.22,.88,2.19);box(lit,78+d*11,4.55,53,1,.15,2)}
// dish with a mechanical yoke and a separate service hut
stack(-83,24,3.65,3.3,9.6);ring(steel,-83,13.88,24,2.7,2,.8);
for(let d of [-1,1])armor(gold,-83+2.11*d,15,24,.48,3.7,.86);
const bowl=new T.SphereGeometry(7.5,44,16,0,pi*2,2.17,.97159);
put(bowl,silver,-83,22,24,1,1,1,0,-.42,-.51);
let center=new T.Vector3(-83,22,24),qDish=new T.Quaternion().setFromEuler(new T.Euler(-.51,0,-.42,'YXZ'));
let dish=(x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(qDish).add(center).toArray();
for(let j=0;j<28;j++){let a=2*pi*j/28,b=2*pi*(j+1)/28;
let p=dish(6.2*S(a),-4.23,6.2*C(a));
beam(steel,...p,...dish(6.2*S(b),-4.23,6.2*C(b)),.17);
beam(iron,...p,...dish(0,-7.62,0),.13);
if(j%7===0)beam(ink,...p,...dish(0,0,0),.13)}
put(gem,violet,-83,22,24,.48,.72,.48);glow(-83,22,24,2.79,violet);
armor(steel,-94,6.43,25,10.17,5.7,9);armor(iron,-94,9.6,25,10.45,.79,9.46);
box(ink,-94,6.55,29.8,7.62,5.25,.72);
for(let d of [-1,1]){box(steel,-94+d*1.53,5.75,30.28,3.07,4.13,.26);box(lit,-94+.24*d,5.73,30.43,.13,3.82,.09)}
for(let i=0;i<8;i++)box(blue,-97.21+i*.91,8.45,30.25,.64,.42,.09);
landing(-73,4.34,30,6.1);crate(-88,3.7,32,1.58);
for(let j=0;j<4;j++)torus(j%2?blue:gold,-83,10+j*.69,24,3.32,.092);
// Mining concentrator
for(let [y,R,h,k] of [[4,7,.9,steel],[4.6,6.5,.35,gold],[5.1,6,.78,ink],[5.52,5.88,.22,purple],[5.99,5.5,.78,iron],[6.52,5,.26,gold],[6.79,4.7,.34,steel],[6.98,4.23,.16,violet]])ring(k,0,y,-94,R,h,1,16);
for(let i=0;i<22;i++){
let a=rnd()*6.28,D=3.46*rnd(),H=3.1+6.53*(1-D/4);
put(gem,i%3?0x8846d7:0xbc87ff,S(a)*D,6+H*.31,-94+C(a)*D,.74,H,.84,a,-D*.114)}
glow(0,8,-91,10,purple,.8);
radial(8,0,-94,6.12,(x,z,a,i)=>{
armor(ink,x,8,z,1.58,8.86,1.45,a);
box(iron,x,5.7,z,1.74,2.34,1.61,a);
box(i%2?violet:purple,x+.78*S(a),9.55,z+.78*C(a),.84,4.34,.11,a);
glow(x+S(a),9,z+C(a),3.1,purple,.44);
armor(gold,x,12.49,z,1.75,.64,1.66,a);
box(steel,x,13.19,z,1.27,1.08,1.22,a)
},pi/8);
torus(steel,0,13.62,-94,6.11,.57);torus(violet,0,13.12,-94,6.05,.1);torus(brass,0,13.93,-94,6.14,.38);
torus(lit,0,3.68,-94,9.32,.06);
for(let d of [-1,1])stack(d*12,-98,3.5,2.33,13);

