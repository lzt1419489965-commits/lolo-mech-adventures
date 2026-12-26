// Camera-space glints are attached to the actual articulated blade tips.
const tips={},sparkSprites={}
for(const side of ['左','右']){
 const attr=bones[side+'旋翼刀'].children[0].geometry.attributes.position,tip=V(),a=V()
 for(let i=0;i<attr.count;i++){a.fromBufferAttribute(attr,i);if(a.lengthSq()>tip.lengthSq())tip.copy(a)}
 tips[side]=tip
}
function proj(vector){
 const p=vector.clone().project(filmState.cam)
 return [(p.x+1)*960,(1-p.y)*540,p.z]
}
function rand(n){const q=Math.sin(n*156.73+9.57)*47621.5613;return q-Math.floor(q)}
function star(x,y,a,w=500,h=350,cool=false){
 if(a<=0||x<-w||x>1920+w||y<-h||y>1080+h)return
 const g=gfx
 if(!sparkSprites[cool]){
   const img=document.createElement('canvas')
   img.width=img.height=320
   const b=img.getContext('2d'),r=b.createRadialGradient(160,160,0,160,160,160)
   for(const [at,warm,blue] of [[0,'#fffffc','#ffffff'],[.04,'#ffefba','#bcffff'],[.13,'#ffbe56b0','#54e3ffbf'],[.36,'#fe672c59','#20a5fe5e'],[.68,'#ff49151c','#1e77fe10'],[1,'#fa300000','#145fff00']])r.addColorStop(at,cool?blue:warm)
   b.fillStyle=r;b.fillRect(0,0,320,320);sparkSprites[cool]=img
 }
 g.save();g.globalCompositeOperation='lighter';g.globalAlpha=clamp(a)
 g.drawImage(sparkSprites[cool],x-w/2,y-h/2,w,h);g.restore()
}
function burst(x,y,age,size,seed,count=85,cool=false){
 if(age<0||age>35)return
 const t=age/35,g=gfx
 star(x,y,.85*(1-smooth(0,.48,t)),size*2.1,size*1.76,cool)
 star(x,y,.83*(1-smooth(0,.34,t)),size*4,size*.23,cool)
 g.save();g.globalCompositeOperation='lighter'
 for(let j=0;j<count;j++){
   const n=j*13.91+seed,ang=rand(n)*pi*2,l=.32+.68*rand(n+4)
   if(t>=l)continue
   const u=t/l,reach=size*(.17+rand(n+1)*1.06)*(.07+1.6*t-.77*t*t)
   const len=(2+rand(n+5)*40)*(1-u)*size/460
   const X=x+Math.cos(ang)*reach,Y=y+.76*Math.sin(ang)*reach+size*t*t*.5
   g.globalAlpha=(1-u)**.75
   g.fillStyle=cool?j%4?'#63ddff':'#f3fcff':j%4?'#ff9233':'#fff9aa'
   g.save();g.translate(X,Y);g.rotate(ang);g.beginPath()
   g.moveTo(-len,0);g.lineTo(0,-.65-rand(n+11)*2.2);g.lineTo(4,0);g.lineTo(0,1.44);g.fill();g.restore()
 }
 g.restore()
}
function gleam(x,y,amount,cool=false){
 star(x,y,amount,340,320,cool);star(x,y,amount,806,29,cool)
 star(x,y,amount*.8,18,143,cool)
}
function blades(f){
 const joints=filmState.joints,g=gfx
 if(!joints)return
 let k=f-cue.skill
 const glow=Math.max(...[417,445,665,729,827,860,902,920,946,1041,1140,1191].map(mark=>1-smooth(1,11,Math.abs(mark-f))))
 const a=glow*.85+(k>=0&&k<=248?.27:.06)
 if(a<.13)return
 for(const side of ['左','右']){
   const joint=joints[side+'旋翼刀']
   const [x,y,z]=proj(joint.localToWorld(tips[side].clone()))
   if(z>=1||z<0)continue
   const [X,Y]=proj(anchor(joint))
   g.save();g.globalCompositeOperation='lighter'
   const line=g.createLinearGradient(X,Y,x,y)
   line.addColorStop(0,'#fef0a400');line.addColorStop(.42,'#ffad4b');line.addColorStop(1,'#fff9da')
   g.strokeStyle=line;g.beginPath();g.moveTo(X,Y);g.lineTo(x,y)
   for(const [w,b] of [[26,.095],[12,.22],[5,.57]]){g.globalAlpha=clamp(a*b);g.lineWidth=w;g.stroke()}
   g.restore()
   gleam(x,y,a*.97)
   if(k>140&&k<240&&glow>.32){
     const head=proj(anchor(joints['颈部旋转']))
     const d=Math.atan2(y-head[1],x-head[0]),R=Math.hypot(x-head[0],y-head[1])
     g.save();g.translate(head[0],head[1]);g.rotate(d)
     g.globalCompositeOperation='lighter'
     const dir=side==='左'?1:-1
     for(let j=1;j<=20;j++){
       g.beginPath();g.strokeStyle='#ff9840';g.lineWidth=(21- j)*.82
       g.globalAlpha=(1-j/21)*.74*glow
       g.arc(0,0,R,dir*(j-1)*.038,dir*j*.038,dir<0);g.stroke()
     }
     g.restore()
   }
 }
}
function sweepLight(f){
 if(f<977||f>=1033)return
 const d=filmState.wave
 const g=gfx,[x,y,z]=proj(V(0,1.32,105-d))
 if(z>=0&&z<1){
   const k=smooth(0,5,f-977)
   star(x,y,k*.5*smooth(988,1015,f),1400,367)
 }
 for(const [at,X,Y,Z] of [[1014,-1.3,1.94,94],[1023,3.73,2.02,89]]){
   const p=proj(V(X,Y,Z))
   burst(p[0],p[1],f-at,488,at,128)
 }
}
function optics(f){
 const g=gfx
 g.save()
 const sunScreen=proj(filmState.cam.position.clone().add(V(-55,23,-80.3)))
 if(sunScreen[2]<1&&sunScreen[2]>.5&&sunScreen[0]>-270&&sunScreen[0]<2100&&sunScreen[1]>-200&&sunScreen[1]<1100){
   const [x,y]=sunScreen
   star(x,y,.4,1320,650)
   star(x,y,.22,2410,53)
 }
 blades(f)
 if(f>=cue.impact&&f<cue.identity)sweepLight(f)
 if(f>=385&&f<459){
   const p=proj(anchor(bones['左腕关节']))
   burst(p[0],p[1],f-403,291,2351,36)
 }
 for(const [at,x,y,sz] of [[445,921,421,420],[542,1000,850,512],[744,933,942,657],[946,991,855,764],[1033,1230,630,770],[1176,1340,536,737]]){
   burst(x,y,f-at,sz,at)
 }
 const wind=Math.max(smooth(104,130,f)*(1-smooth(159,169,f)),smooth(488,525,f)*(1-smooth(541,552,f)),
 smooth(737,747,f)*(1-smooth(758,767,f)),smooth(793,804,f)*(1-smooth(813,821,f)),smooth(929,943,f)*(1-smooth(947,958,f)))
 if(wind>0){
   g.save();g.globalCompositeOperation='lighter'
   for(let j=0;j<70;j++){
     let a=rand(j*3+8)*pi*2
     let d=((rand(j+6)+f*.066)%1),rr=465+1050*d*d
     let u=Math.cos(a)*rr,v=Math.sin(a)*rr*.68
     g.fillStyle='#ffd692';g.globalAlpha=wind*rand(j+83)*.6*d
     g.beginPath();g.moveTo(965+u,504+v);g.lineTo(966+u*1.43,502+v*1.43);g.lineTo(963+u*1.43,508+v*1.43);g.fill()
   }
   g.restore()
 }
 const weight=Math.max(.25,smooth(940,970,f),smooth(400,470,f)*(1-smooth(535,558,f)))
 g.globalCompositeOperation='lighter'
 for(let j=1;j<=136;j++){
   const depth=rand(j+64),u=depth**3,k=rand(j+13)
   let x=(rand(j)*2220+f*(.49+u*2.7)+15*Math.sin(j+f*.026))%2220-150,y=1180-((k*1370+f*(.5+u*3.6))%1370)
   const v=.9+u*3.1
   g.globalAlpha=(.46+.4*Math.cos(j*3+f*.055))*weight
   g.fillStyle=j%3?'#ff9a3a':'#ffe190'
   g.beginPath();g.ellipse(x,y,v*.64,v*1.67,.67,0,pi*2);g.fill()
 }
 g.restore()
 const flash=Math.max(...[[45,.24,5],[166,.29,4],[279,.24,4],[385,.18,4],[444,.63,12],[544,.34,6],[637,.34,4],[744,.55,6],[806,.65,7],[903,.28,4],[919,.25,4],[946,.72,8],[1023,.4,6],[1033,.59,6],[1173,.47,7]].map(([t,a,d])=>a*(1-smooth(0,d,abs(f-t)))))
 if(flash>0){
   g.save();g.globalAlpha=flash;g.fillStyle='#fff2db';g.fillRect(0,0,1920,1080);g.restore()
 }
}
