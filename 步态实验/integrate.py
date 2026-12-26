from pathlib import Path
def edit(name,pairs):
 p=Path(name);s=p.read_text(encoding='utf8')
 for a,b in pairs:
  assert a in s,a
  s=s.replace(a,b,1)
 p.write_text(s,encoding='utf8')
edit('game.js',[('function reset(){','const gait=createGait();let cruise=false\nfunction reset(){gait.clear();'),("if(k==='KeyT')","if(k==='KeyC'&&state==='play'){cruise=!cruise;draw.idle=false;message(cruise?'巡行模式':'战斗跑动');return}\n if(k==='KeyT')"),('(fast?10:6)','(fast?10:cruise?1.6:6)'),('if(moving)walk+=dt*speed*2.25',''),('let stride=moving?Math.sin(walk)*(z||1):0','let stride=0'),('+.024*Math.sin(elapsed*2)+(moving&&form===\'robot\'?.075*Math.abs(stride):0)',''),("if(form==='flight')spinRotor(elapsed);","stride=gait.update(dt,fast,cruise&&!fast);if(form==='flight')spinRotor(elapsed);"),("?'机甲':form","?(fast?'冲刺':cruise?'巡行':'机甲'):form"),("bones[k+'髋关节'].rotateX(-stride*t*(z?.57:.14));bones[k+'髋关节'].rotateZ(stride*t*x*.32)",""),("bones[k+'膝关节'].rotateX(moving?Math.max(0,t*Math.cos(walk))*.79:0)",""),('stride*t*.28','stride*t*(cruise&&!fast?.155:.265)*(1-swing)'),('window.inspectGame=()=>({pos','window.inspectGame=()=>({feet:gait.read(),pos')])
