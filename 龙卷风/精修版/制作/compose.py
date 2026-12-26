from pathlib import Path
base=Path(__file__).resolve().parent
src=(base.parents[1]/'建模.py').read_text(encoding='utf-8-sig')
def piece(name,start='',end=''):
 path=base/(name+'.py')
 if path.exists():return path.read_text(encoding='utf-8-sig').rstrip()+'\n'
 return src[src.index(start):src.index(end,src.index(start))]
top=src[:src.index('def badge(')]
top=top.replace('ed5919','e7570e').replace('ff7225','ef5a0e').replace('b7320d','b6380e').replace('f3f7fc','e7eeef').replace('111927','21252a').replace('ca1930','bd0422').replace('ffcd21','ffce10')
out=top+piece('torso')+piece('head',"coll('02","coll('03")+piece('podwing')+piece('hands',' fore=node',' coll(\'06')+piece('legs'," coll('06"," arm.rotation_euler.y=-s*.163")+piece('backpose')+piece('studio')
(base/'assemble.py').write_text(out,encoding='utf-8')
compile(out,'assemble.py','exec')
