from pathlib import Path
import yt_dlp, requests, concurrent.futures as cf, sys, time, subprocess
from urllib.parse import urlparse
p=Path(__file__).resolve().parents[1]/'参考'
bv='BV1x7TvzVEcs'
url='https://www.bilibili.com/video/'+bv+'/'
with yt_dlp.YoutubeDL({'quiet':True,'noplaylist':True,'socket_timeout':12}) as y:
 m=y.extract_info(url,download=False)
 print(m['title'],m['uploader'],m['duration'],m.get('description','')[:200],flush=True)
 fs=m['formats']
 print([(f['format_id'],f.get('vcodec'),f.get('height'),urlparse(f['url']).netloc) for f in fs],flush=True)
 def download(f):
  u=f['url']
  def get(a,b):
   for i in range(3):
    try:
     r=requests.get(u,headers={**f['http_headers'],'Referer':url,'Range':f'bytes={a}-{b}'},timeout=15)
     if r.status_code==206 and r.headers.get('Content-Range','').startswith(f'bytes {a}-{b}/') and len(r.content)==b-a+1:return r
     print('status',r.status_code,r.headers.get('Content-Range'),a,b,flush=True)
     if r.status_code in (403,404):break
    except Exception as e: print(type(e).__name__)
    time.sleep(1)
   raise ValueError(f['format_id'])
  N=int(get(0,65535).headers['Content-Range'].split('/')[-1])
  out=p/(bv+'.'+f['format_id']+'.part')
  step=1024*1024
  with cf.ThreadPoolExecutor(max_workers=4) as ex,open(out,'wb') as w:
   for r in ex.map(lambda n:get(n,min(n+step,N)-1),range(0,N,step)):w.write(r.content)
  if out.stat().st_size!=N:raise ValueError('size mismatch')
  print('success',f['format_id'],N,flush=True)
  return out
 vf=sorted([f for f in fs if f.get('height')],key=lambda f:(f['height'],f['vcodec'].startswith('avc')),reverse=True)
 for f in vf:
  try:v=download(f);break
  except ValueError as e:print(e)
 else:sys.exit('video unavailable')
 subprocess.run(['ffmpeg','-v','error','-y','-i',v,'-c','copy','-movflags','+faststart',p/(bv+'.mp4')],check=True)
