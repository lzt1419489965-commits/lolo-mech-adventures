// Underground bridge, lava basin and crystal seam.
ring(0x271934,0,-189,0,48,5);
radial(48,0,0,35,(x,z,a,i)=>{
box(0x311d49,x,-202,z,7,27,4,a);
for(let j=0;j<3;j++)put(stones[i%4],0x352242,x*.89,-203+j*5,z*.89,4+rnd()*6,11,5+rnd()*3,a,.17*rnd());
put(rock,0x4e315d,x*.56,-190,z*.56,5,rnd()*7+2,6,a)});
for(let i=0;i<300;i++){let x=rnd()*46-23;if(abs(x)>4.9)put(stones[i%4],0x4a2d3d,x,-210.16,rnd()*42-22,rnd()*2.6,.26+rnd()*1.36,2,rnd())}
for(let i=0;i<33;i++){
let x=rnd()*18-9,z=-13-rnd()*9;
put(gem,i%4?0x9351d7:0xc38fff,x,-205,z,1+rnd()*1.99,4.5+9*rnd(),1.69,rnd(),rnd()-.5)}
ring(steel,0,-209.2,-15,10,1.95);
for(let x of [-4,0,4]){glow(x,-204,-10,12,'#b264ff',.54);glow(x,-201,-9,10,'#8636ff',.32)}
for(let z=-12;z<=24;z+=2){
box(road,0,-208.94,z,7.1,1.38,1.984);
for(let d of [-1,1]){
box(gold,d*3.08,-208.21,z,.084,.1,2);
box(ink,d*3.46,-207.82,z,.46,1.4,2.01);
box(lit,d*3.34,-207.052,z,.12,.09,2);
if(z%4==0){
armor(steel,d*3.48,-207.3,z,.82,2.61,.84);
box(gold,d*3.48,-206.58,z,.91,.21,.92);
box(lit,d*3.48,-205.89,z,.64,.39,.65);
glow(d*3.48,-205.72,z,2.1,lit,.46);
if(z%8===0)box(steel,d*3.86,-205.98,z,.56,2.62,.64,0,-d*.26);
glow(d*7,-208.1,z,10,'#ff500d',.69);
}}}
for(let i=0;i<6;i++)torus([gold,ink,violet,steel,lit,ink][i],0,-205.74,-4,4+i*.39,i%2?.37:.081,true);
radial(40,0,0,5.68,(x,z,a,i)=>{box(i%2?lit:gold,x,-205.74+z,-3.65,.23,.52,.22,0,-a)});
for(let d of [-1,1]){armor(ink,6*d,-205.3,-4,1.86,9,2.66);for(let i=0;i<7;i++)box(i%2?gold:lit,6*d,-208+i*1.03,-2.55,1.6,.24,.3)}


