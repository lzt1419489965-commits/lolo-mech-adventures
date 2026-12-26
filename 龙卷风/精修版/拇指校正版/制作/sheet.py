from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import shutil,sys
D=Path(__file__).resolve().parent
def font(size,bold=False):return ImageFont.truetype('C:/Windows/Fonts/msyh'+('bd' if bold else '')+'.ttc',size)
def lay(rows,name):
 w,h=620,508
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

lay([[('before-Rgrip','右手  ·  换边前','第 75 帧'),('final-Rgrip','右手  ·  换边后','第 75 帧')],[('before-Lgrip','左手  ·  换边前','第 75 帧'),('final-Lgrip','左手  ·  换边后','第 75 帧')]],'拇指换边对照')
lay([[('final-Ropen','右手  ·  展掌','第 140 帧'),('final-Lopen','左手  ·  展掌','第 140 帧')]],'双手展掌')
