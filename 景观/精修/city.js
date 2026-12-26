function band(x,z,y,R,h,count=40){
ring(carbon,x,y,z,R,h);
for(let d of [-1,1]){ring(steel,x,y+d*h*.47,z,R+.18,.17);ring(d>0?brass:iron,x,y+d*h*.38,z,R+.14,.065)}
radial(count,x,z,R,(X,Z,a,i)=>{
let width=pi*R/count;
box(i%5?iron:brass,X,y,Z,.092,h,.21,a);
for(let j=0;j<2;j++)box((i+j)%7===0?lit:rnd()>.2?i%3?violet:blue:iron,X+width*C(a),y+(j-.5)*h*.28,Z-width*S(a),1.35*width,Math.min(.18,h*.18),.085,a)})}
function stack(x,z,y,R,H){
ring(iron,x,y+H*.5,z,R,H,.86,16);
for(let [t,w,k,h] of [[.04,1.21,ink,.11],[.105,1.18,gold,.04],[.16,1.09,steel,.1],[.24,1.02,ink,.034],[.61,1.01,ink,.026],[.76,1.1,gold,.04],[.87,.98,steel,.12],[.94,.85,ink,.055]])ring(k,x,y+t*H,z,R*w,h*H,1,16);
radial(12,x,z,R*.96,(X,Z,a,i)=>{
box(i%3?silver:gold,X,y+H*.46,Z,R*.31,H*.48,.18,a);
if(i%3===0)box(blue,X+.11*S(a),y+H*.44,Z+.11*C(a),.055,H*.32,.045,a)});
band(x,z,y+H*.82,R,Math.min(H*.11,1.6),12);
ring(silver,x,y+H,z,R*.82,H*.14,.24,16);ring(brass,x,y+H*1.125,z,R*.075,H*.18,.18,8);ring(lit,x,y+H*1.22,z,.09,.18)}
function balcony(x,y,z,R,count,H=.8){
for(let dy of [H,H*.28])torus(dy===H?brass:iron,x,y+dy,z,R,.045);
radial(count,x,z,R,(X,Z,a)=>box(steel,X,y+H*.5,Z,.08,H,.1,a))}
function crest(x,y,z,R,side=1){
let tilt=side>0?0:pi;
put(geo.badge??=new T.CylinderGeometry(1,1,.23,8),gold,x,y,z,R,1,R,0,0,pi/2);
put(geo.badge,carbon,x,y,z+.14*side,R*.88,1,R*.88,0,0,pi/2);
for(let d of [-1,1]){beam(lit,x+d*R*.53,y,z+side*.27,x,y+R*.61*d,z+side*.27,.12*R,.09);beam(gold,x+d*R*.53,y,z+side*.27,x,y-R*.61*d,z+side*.27,.1*R,.08)}
put(gem,white,x,y,z+side*.31,.17*R,.49*R,.1)}
function landing(x,y,z,R){
ring(ink,x,y-.8,z,R*.82,1.22,1.15);ring(gold,x,y-.5,z,R,.22);ring(steel,x,y-.25,z,R,.42);
ring(iron,x,y-.06,z,R*.88,.1);ring(road,x,y,z,R*.79,.075);
torus(lit,x,y+.05,z,R*.71,.042);torus(violet,x,y-.23,z,R,.081);
radial(16,x,z,R*.93,(X,Z,a,i)=>{box(i%2?gold:blue,X,y,Z,R*.19,.06,R*.063,a);if(i%4===0)glow(X,y,Z,1.4,blue,.32)});
for(let d of [-1,1])box(silver,x+R*.21*d,y+.055,z,R*.095,.016,R*.68);
box(silver,x,y+.055,z,R*.41,.02,R*.092)}
// A double deck supported by an armoured drum.
for(let [y,R,h,k,t] of [[-15,17,15,ink,1.26],[-9,20,4,steel,1.34],[-6.5,28,2,gold,1.02],[-4.2,29,3.8,steel,1],[-1.5,30,1.7,ink,1.06],[-.36,31,.63,road,1],[10,30,1.25,ink,1],[10.85,30,.53,steel,1],[11.23,29,.2,iron,1],[12.5,15,3,steel,.83],[25,10.3,24,ink,1],[38,10.7,2.3,steel,.7],[47,6.6,17,steel,1],[56.5,7.5,2,gold,.6],[60,4.45,7,ink,1],[64,5.38,2.35,iron,.74],[65.67,4,1.2,steel,.51]])ring(k,0,y,0,R,h,t,80);
for(let [y,R,h] of [[-5.3,29.4,1.5],[-2.7,30,1.6],[10.4,30.1,1.5],[13,15,1.65],[16.3,11,2.2],[20,10.5,1.5],[25,10.54,1.94],[30,10.45,1.32],[35.45,10.5,2.3],[38,10.9,1.7],[41,7.9,1.8],[44.5,7.36,2],[48,7.22,2],[51.5,7.3,1.93],[55.1,7.98,2.6],[58,4.92,1.4],[63,5.35,1.24]])band(0,0,y,R,h,Math.round(R*5));
for(let [y,R] of [[-1,31.5],[10,30.3],[14,14],[18,10.48],[33,10.48],[37,11],[40,8],[43.6,7.54],[47.1,7.5],[50.6,7.5],[54.2,8.14],[56,8],[62.5,5.5],[64.6,5.1]]){torus(violet,0,y,0,R,.095);torus(steel,0,y-.32,0,R,.18)}
radial(24,0,0,10.43,(x,z,a,i)=>{
box(i%3?iron:gold,x,26,z,i%3?.28:.86,21.6,.44,a);
if(i%3===0){
for(let d of [-1,1])box(brass,x+d*.56*C(a),26,z-d*.56*S(a),.14,21,.6,a);
for(let j=0;j<16;j++)box(j%4?steel:ink,x*1.025,17+j*1.18,z*1.025,.68,.14,.24,a);
box(lit,x*1.04,26,z*1.04,.07,19,.11,a)}
if(i%2===0){box(iron,x*.43,60,z*.43,.4,5.5,.34,a);box(i%6?blue:lit,x*.445,60,z*.445,.11,3.5,.09,a)}
});
ring(gold,0,67.5,0,.18,3.8,.25);glow(0,69,0,1.5,lit);
for(let j=0;j<4;j++)ring(j%2?gold:ink,0,64.8+.42*j,0,4.7-.87*j,.15);
radial(8,0,0,18.8,(x,z,a,i)=>stack(x,z,11.34,i%2?2.12:1.75,i%2?17:13),pi/8);
radial(16,0,0,26,(x,z,a,i)=>{
if(x<0&&z>10&&z<23)return; ring(steel,x,5,z,1.34,10);band(x,z,6,1.52,1,12);
for(let dy of [1,8.6])ring(brass,x,dy,z,1.65,.52);
if(i%4===1){stack(x,z,11.36,2.68,5)}
else{ring(ink,x,11.76,z,1.5,.8);ring(gold,x,12.26,z,1.36,.2);ring(violet,x,12.48,z,1,.22)}
},pi/16);
balcony(0,11.34,0,29,90);balcony(0,39.1,0,9.1,60);
radial(48,0,0,27.7,(x,z,a,i)=>{
box(iron,x,-4.4,z,1.2,6,2.5,a);
box(steel,x,8.88,z,2.7,1,3,a);box(i%3?lit:violet,x,8.32,z,1.91,.09,.32,a)});
radial(10,0,0,20.6,(x,z,a,i)=>{
let y=48+S(3*a)*3.1;
ring(ink,x,y-.48,z,1,1.86,2.85,16);ring(steel,x,y+.62,z,3,.58,.74,16);
band(x,z,y,2.95,.86,18);ring(gold,x,y-.67,z,2,.34);ring(ink,x,y-1.6,z,.28,1.6,2,8);ring(violet,x,y+1,z,1.5,.18);
torus(purple,x,y+.52,z,2.92,.08);
put(gem,0x7245d4,x,y+10,z,1.04,8.1,1.04,a);put(gem,0xb589ff,x+.37,y+10,z+.28,.43,7.4,.48,a);
glow(x,y+2,z,4,violet,.66);glow(x,y+10,z,5,purple,.27)
},.23);



