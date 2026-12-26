// Resolve the slashes along the bridge using the game's existing hit response.
function makeSweep(){
 const origin=V(),travel=V(),normal=V()
 let age=-1
 function clear(){age=-1}
 return {clear,fire(){
   age=0
   origin.copy(pos);travel.set(-Math.sin(yaw),0,-Math.cos(yaw));normal.set(-travel.z,0,travel.x)
   for(let i=shots.length-1;i>=0;i--)if(shots[i].bad){s.remove(shots[i].o);shots.splice(i,1)}
   sound(680,48,.26,.14)
 },tick(dt){
   if(age<0)return
   age+=dt
   const d=age*46
   for(const target of [...drones]){
     const dp=target.a.getWorldPosition(V()),delta=dp.clone().sub(origin)
     const front=delta.dot(travel),width=2.54+Math.min(4.85,Math.max(0,front)*.24)
     if(front< -1||front>30||front>d+1.8||Math.abs(delta.dot(normal))>width)continue
     target.life=0;hit=.21;kills++;s.remove(target.root);drones.splice(drones.indexOf(target),1)
     sparks(dp,24);sound(105,28,.23,.2);status()
     message(kills===6?'航道已清空　·　前往能源核心':'击落巡逻机　 '+kills+' / 6')
   }
   if(d>=30)clear()
 }}
}
