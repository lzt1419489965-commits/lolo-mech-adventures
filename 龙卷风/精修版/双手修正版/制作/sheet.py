from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import shutil,sys
D=Path(__file__).resolve().parent
def font(size,bold=False):return ImageFont.truetype('C:/Windows/Fonts/msyh'+('bd' if bold else '')+'.ttc',size)
def lay(rows,name):
 w,h=904,740
 pad=24
 gap=18
 label=82
 H=pad+len(rows)*(label+h)+8
 W=2*w+2*pad+gap
 sheet=Image.new('RGB',(W,H),'#1b2026')
 draw=ImageDraw.Draw(sheet)
 for j,pair in enumerate(rows):
  for k,(filename,title,detail) in enumerate(pair):
   x=pad+k*(w+gap)
   y=8+j*(label+h)
   src=Image.open(D/(filename+'.png'))
   assert src.size==(w,h)
   sheet.paste(src,(x,y+label))
   accent='#ff8040' if not filename.startswith('before') else '#9da6b2'
   draw.rounded_rectangle((x,y+23,x+7,y+59),radius=3,fill=accent)
   draw.text((x+25,y+40),title,fill='#f5f5f5',anchor='lm',font=font(34,True))
   draw.text((x+w-4,y+40),detail,fill='#bbc3cd',anchor='rm',font=font(26))
 path=D.parent/(name+'.png')
 sheet.save(path)
 sheet.thumbnail((940,920),Image.Resampling.LANCZOS)
 sheet.save(D/(name+'小样.png'))
 print(name,path.stat().st_size)
if 'before' in sys.argv:
 lay([[('before-R','右手  ·  修复前','第 75 帧'),('final-R','右手  ·  修复后','第 75 帧')],[('before-L','左手  ·  修复前','第 75 帧'),('final-L','左手  ·  修复后','第 75 帧')]],'双手修复对照')
if 'grip' in sys.argv:
 lay([[('final-Rgrip','右手  ·  掌心侧','第 75 帧'),('final-Lgrip','左手  ·  掌心侧','第 75 帧')],[('final-R45','右手  ·  交叉架刀','第 45 帧'),('final-L45','左手  ·  交叉架刀','第 45 帧')]],'双手握刀特写')
if 'hero' in sys.argv:
 shutil.copyfile(D/'final-full.png',D.parent/'横刀突进.png')
 img=Image.open(D/'final-full.png');img.thumbnail((826,740),Image.Resampling.LANCZOS)
 img.save(D/'横刀突进小样.png')
