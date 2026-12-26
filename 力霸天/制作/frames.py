import cv2,numpy as np,pathlib,sys
base=pathlib.Path(__file__).resolve().parent.parent
ref=base/'参考'
v=cv2.VideoCapture(str(next(ref.glob('*BV1NuoyB5EUF*.mp4'))))
fps=v.get(cv2.CAP_PROP_FPS)
def read(t):
 v.set(cv2.CAP_PROP_POS_FRAMES,round(t*fps))
 ok,b=v.read()
 if not ok:raise ValueError(t)
 return b
def save(p,b):
 cv2.imencode(p.suffix,b)[1].tofile(str(p))
if sys.argv[1]=='s':
 for t in sys.argv[2:]:
  save(ref/(t+'.png'),read(float(t)))
else:
 a,b,d=map(float,sys.argv[1:4]);w,n=map(int,sys.argv[4:6]);h=int(w*9/16)
 times=np.arange(a,b,d)
 out=np.zeros((((len(times)-1)//n+1)*h,n*w,3),'uint8')
 for j,t in enumerate(times):
  tile=cv2.resize(read(t),(w,h),interpolation=cv2.INTER_AREA)
  cv2.putText(tile,'%g'%t,(5,20),0,0.62,(0,0,0),4)
  cv2.putText(tile,'%g'%t,(5,20),0,0.62,(0,255,255),1,cv2.LINE_AA)
  r,c=divmod(j,n);out[r*h:(r+1)*h,c*w:(c+1)*w]=tile
 save(base/'制作'/(sys.argv[6]+'.jpg'),out)



