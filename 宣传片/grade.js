const pool=document.createElement('canvas')
pool.width=320;pool.height=180
const pool2=pool.getContext('2d')
function typeFilm(f){
 const g=gfx
 for(const [start,end,txt] of TL.captions){
   if(f<start||f>=end)continue
   const alpha=Math.min(smooth(start-1,start+2,f),1-smooth(end-4,end,f))
   g.save()
   const h=g.createLinearGradient(0,874,0,1080)
   h.addColorStop(0,'#10092200');h.addColorStop(1,'#0c071983')
   g.globalAlpha=alpha;g.fillStyle=h;g.fillRect(0,874,1920,206)
   g.font='bold 52px "Microsoft YaHei",sans-serif';g.textAlign='center';g.textBaseline='middle'
   g.letterSpacing='5px'
   g.fillStyle='#fffaf1';g.strokeStyle='#150d26d6';g.lineJoin='round';g.lineWidth=7
   g.shadowColor='#120616e0';g.shadowBlur=12;g.shadowOffsetY=4
   g.strokeText(txt,960,976);g.shadowColor='transparent';g.fillText(txt,960,976)
   g.restore()
 }
 if(f>=967&&f<1068){
   g.save()
   const h=g.createLinearGradient(0,694,0,1080)
   h.addColorStop(0,'#0f082000');h.addColorStop(1,'#130622bd')
   g.globalAlpha=smooth(967,988,f)*(1-smooth(1056,1068,f));g.fillStyle=h;g.fillRect(0,694,1920,386)
   g.translate(960,874);g.transform(1,-.04,-.23,1,0,0)
   g.font='900 160px "Microsoft YaHei"';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round'
   const enamel=g.createLinearGradient(0,-78,0,89)
   for(const [v,col]of [[0,'#ffffff'],[.46,'#fff8df'],[.48,'#fba33c'],[.62,'#ffd254'],[1,'#ff6c0a']])enamel.addColorStop(v,col)
   for(const [n,i] of [968,977,993,1003,1014].entries()){
     const t=clamp((f-i)/7)
     if(!t)continue
     const u=(1-t)**3,z=1+1.6*u
     const char='闪电旋风劈'[n]
     g.save();g.translate(174*(n-2)+120*u,-172*u);g.scale(z,z)
     g.globalAlpha=clamp(t*2)*(1-smooth(1059,1068,f))
     g.lineWidth=28;g.strokeStyle='#281326';g.strokeText(char,0,10)
     g.lineWidth=20;g.strokeStyle='#391e49';g.strokeText(char,0,0)
     g.lineWidth=5;g.strokeStyle='#fff4cc';g.strokeText(char,0,0);g.fillStyle=enamel;g.fillText(char,0,0)
     g.restore()
   }
   g.restore()
   if(f>1014)gleam(570+clamp((f-1015)/29)*810,907,1-smooth(16,36,f-1014))
 }
}
function copyFilm(f){
 gfx.setTransform(W/1920,0,0,W/1920,0,0)
 const g=gfx
 g.save()
 const intensity=Math.max(...[166,279,444,543,744,806,902,919,946,1014,1023,1033,1173].map(a=>1-smooth(0,7,Math.abs(f-a))))
 const pad=4+intensity*15
 g.drawImage(r.domElement,-pad+intensity*12*Math.cos(f*8),-pad*.5625+intensity*8*Math.sin(f*11),1920+2*pad,1080+1.125*pad)
 pool2.drawImage(r.domElement,0,0,320,180)
 g.globalCompositeOperation='screen'
 g.globalAlpha=.135
 g.filter='blur('+Math.max(3,12*W/1920)+'px) contrast(158%) brightness(79%)'
 g.drawImage(pool,0,0,1920,1080)
 g.restore()
 optics(f)
 const rim=g.createRadialGradient(960,492,220,960,500,1210)
 rim.addColorStop(0,'#11092600');rim.addColorStop(.65,'#0c052320');rim.addColorStop(1,'#0c041cb8')
 g.fillStyle=rim;g.fillRect(0,0,1920,1080)
 typeFilm(f)
 if(f>=cue.mark){
   const k=smooth(cue.mark,cue.mark+8,f)
   const shade=g.createLinearGradient(766,0,1820,260)
   shade.addColorStop(0,'#19092900');shade.addColorStop(1,'#170b2873')
   g.save();g.globalAlpha=k;g.fillStyle=shade;g.fillRect(0,0,1920,1080);g.restore()
   drawMark(g,1410,527,842,(f-cue.mark+1)/16)
   if(f>1184)gleam(1055+Math.min(1,(f-1184)/38)*720,511,Math.sin(pi*clamp((f-1184)/38))**2*.75,true)
 }
 const fade=Math.max(1-smooth(-1,6,f),smooth(1271,1289,f),.86*(1-smooth(0,6,Math.abs(f-1067))))
 if(fade>0){g.save();g.globalAlpha=fade;g.fillStyle='#06030d';g.fillRect(0,0,1920,1080);g.restore()}
}
window.DURATION=totalFrames/fps
window.renderFrame=time=>{
 const f=Math.min(totalFrames-1,Math.max(0,Math.round(time*fps)))
 frame3d(f);copyFilm(f)
}
window.jpeg=f=>{window.renderFrame(f/fps);return film.toDataURL('image/jpeg',.968).slice(23)}
window.FILM_READY=true
if(!exportOnly){
 const soundTrack=new Audio('原声剪辑.wav'),control=document.createElement('button')
 control.id='player';control.textContent='播放宣传片';document.body.append(control)
 window.renderFrame(41)
 function change(){if(soundTrack.paused){control.hidden=true;soundTrack.play();requestAnimationFrame(play)}else{soundTrack.pause();control.hidden=false;control.textContent='继续播放'}}
 function play(){if(soundTrack.paused)return;window.renderFrame(soundTrack.currentTime);requestAnimationFrame(play)}
 soundTrack.onended=()=>{control.hidden=false;control.textContent='重播';window.renderFrame(41)}
 film.onclick=control.onclick=change
}
