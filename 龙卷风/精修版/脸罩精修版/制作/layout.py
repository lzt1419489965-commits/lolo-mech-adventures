from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
d=Path(__file__).resolve().parent
ref=Path('C:/Users/ylzk/AppData/Local/Temp/codex-clipboard-4e0fdd54-a251-4226-89fb-0ac3ecc484bf.png')
def sheet(groups,filename,w,h,preview):
 canvas=Image.new('RGB',(len(groups)*w,h+74),'#30363c')
 pen=ImageDraw.Draw(canvas)
 font=ImageFont.truetype('C:/Windows/Fonts/msyhbd.ttc',29)
 for j,(file,title) in enumerate(groups):
  img=Image.open(ref if file=='ref' else d/(file+'.png')).convert('RGBA')
  fac=min(w/img.width,h/img.height)
  img=img.resize((round(img.width*fac),round(img.height*fac)),Image.Resampling.LANCZOS)
  canvas.paste(img,(w*j+(w-img.width)//2,74+(h-img.height)//2),img)
  pen.rectangle((j*w,0,j*w+w,73),fill='#20262b')
  pen.text((w*j+w*.5,36),title,fill='#ffa05a' if j==len(groups)-1 else '#edf2f5',font=font,anchor='mm')
 canvas.save(d/(filename+'.png'))
 canvas.thumbnail((preview,690),Image.Resampling.LANCZOS);canvas.save(d/(filename+'小样.png'))
sheet([('ref','实物参考'),('old-match','修改前'),('match','脸罩精修版')],'白色脸罩对照',640,814,1100)
sheet([('old-profile','修改前'),('profile','脸罩精修版')],'同角度侧面对照',852,809,1080)
sheet([('face','正面'),('side','斜侧面'),('profile','侧面')],'脸罩三视图',852,809,1200)
for n in ('parts','portrait'):
 im=Image.open(d/(n+'.png')).convert('RGBA')
 a=Image.new('RGB',im.size,'#30363c');a.paste(im,(0,0),im)
 a.save(d/(('分件效果' if n=='parts' else '装机效果')+'.png'))
 a.thumbnail((625,450));a.save(d/(n+'小样.png'))

