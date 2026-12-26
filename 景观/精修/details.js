// Mechanical trim on façades, bridge supports and the loading deck.
radial(32,0,0,27.45,(x,z,a,i)=>{
if(x<0&&z>10&&z<24||abs(x)<8.55&&z>0)return;
ring(ink,x,1.31,z,.61,2.55);ring(iron,x,6.91,z,.43,4.94);
for(let y of [1.92,5.32,7.21])ring(i%2?gold:steel,x,y,z,.72,.42);
beam(steel,x,6.68,z,x*1.066,8.87,z*1.066,.54);
beam(steel,x,5.48,z,x*.83,8.97,z*.83,.35);
box(gold,x*1.038,8.82,z*1.038,4.93,.27,.41,a);
box(ink,x*1.049,8.43,z*1.049,4.84,.34,.38,a);
box(violet,x*1.055,8.45,z*1.055,2.4,.14,.42,a);
if(i%4===1)glow(x,8.22,z,3.22,purple,.42)});
for(let d of [-1,1]){
if(d===1)stack(12.24*d,23.3,.02,1.72,10.37);
for(let j=0;j<4;j++){let x=d*(8.42+j*3.6),z=26-j*1.14;if(d<0)continue;
armor(steel,x,1.32,z,3,2.68,2);box(ink,x,1.63,z+1.01,2.52,.54,.16);
for(let k=0;k<4;k++)box(k%2?blue:lit,x-.81+k*.54,1.63,z+1.14,.35,.21,.11)}
for(let z of [22,26,30]){armor(ink,3.99*d,1.03,z,.78,2.11,.93);box(brass,d*3.99,1.8,z,.88,.26,1.02);box(lit,3.99*d,2.22,z,.62,.21,.72)}
for(let j=0;j<9;j++)box(j%2?steel:gold,2.72*d,.142,17.63+j*1.72,.38,.05,.87,-.47*d);
}
radial(20,0,0,13.63,(x,z,a,i)=>{
armor(ink,x,.39,z,1.34,.83,.83,a);
box(iron,x,.87,z,1.42,.21,.88,a);box(i%3?blue:lit,x*.984,1.02,z*.984,1,.083,.39,a);
box(gold,x*.969,.52,z*.969,.71,.09,.08,a)});
radial(36,0,0,15.4,(x,z,a,i)=>{
box(steel,x,5.25,z,2.79,.31,1.41,a);
box(brass,x*.953,5.47,z*.953,2.61,.09,.12,a);
box(iron,x*.963,5.75,z*.963,.11,.92,.15,a);
box(ink,x,8.16,z,.54,.68,3.74,a);
if(i%3===0)box(violet,x*.98,8.11,z*.98,.62,.14,3.42,a)});
torus(gold,0,6.1,0,14.78,.063);
for(let i=0;i<18;i++){let a=i*pi/9;box(steel,S(a)*3.78,7.97,C(a)*3.78,.45,.79,1,a)}
for(let j=0;j<7;j++){
let a=-1.68+j*.196;
box(steel,S(a)*18.56,3.36,C(a)*18.56,3.54,6.73,1,a);
armor(iron,S(a)*19.18,3.34,C(a)*19.18,2.52,5.85,.51,a);
box(ink,S(a)*19.46,3.86,C(a)*19.46,2.12,1.29,.08,a);
box(lit,S(a)*19.52,4,C(a)*19.52,1.65,.52,.11,a);
box(gold,S(a)*19.52,1.51,C(a)*19.52,2.48,.2,.19,a)}
for(let j=0;j<4;j++)torus(j%2?steel:iron,0,8.55+j*.2,0,22.6+j*1.61,.14);
for(let a of [-1.54,.8,1.7]){
let x=29.95*S(a),z=29.95*C(a);
ring(ink,x,-3.2,z,5.55,4,1.16);ring(gold,x,-1,z,6.14,.33);
landing(x,.31,z,6.26);glow(x,.51,z,4.1,violet,.33)}
for(let i=0;i<19;i++){
let a=.17+i*.32;
let x=S(a)*16,z=C(a)*16;
box(gold,x,11.36,z,.23,.08,8,a);
if(i%3!==0)continue;
armor(steel,x,11.81,z,2.74,.94,1.63,a);
box(ink,x,12.32,z,2.1,.17,1.46,a);
box(blue,x,12.44,z,1.78,.08,.44,a)}
for(let j=0;j<3;j++)torus(j===2?gold:ink,0,11.38,0,16.1+j*.44,.067);
for(let i=0;i<34;i++){
let x=rnd()*195-97;
boulder(x,3+16*rnd(),320+rnd()*38,18+rnd()*22,22+rnd()*34,18+rnd()*16,i)}
for(let d of [-1,1])for(let j=0;j<7;j++){
let x=d*(14+rnd()*12),z=100-rnd()*14;
boulder(x,-1.41,z,2.26+rnd()*3,3+rnd()*2.5,2+rnd()*4,j)}
for(let [x,z] of [[-83,25],[78,42],[0,-94]]){
for(let j=0;j<12;j++){let a=2*pi*j/12;
box(iron,x+13.5*S(a),3.63,z+13.5*C(a),.08,.025,7.9,a)}
torus(brass,x,3.65,z,16.1,.072);torus(ink,x,3.64,z,15.7,.059)}
for(let x of [71.68,84.32]){
for(let j=0;j<8;j++){box(iron,x-3.42+j*.98,12.82,41.32,.72,.25,.32);box(j%2?blue:lit,x-3.42+j*.98,12.82,41.51,.43,.14,.09)}
box(steel,x,3.69,36,9.23,.1,11.6);
for(let j=0;j<4;j++)box(gold,x,3.76,32+j*2.3,.14,.042,1.03)}





