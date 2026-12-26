import yt_dlp,requests,concurrent.futures as cf,pathlib,time,sys,os
p=pathlib.Path(__file__).resolve().parent.parent/'参考'
with yt_dlp.YoutubeDL({'quiet':True,'noplaylist':True}) as y:
 m=y.extract_info("https://www.bilibili.com/video/BV1yRqRB9EuE/",download=False)
 f=next(f for f in m['formats'] if f['format_id']==sys.argv[1])
 print(m['title'],f['height'],m['uploader'])
 def fetch(start,stop):
  for i in range(5):
   try:
    r=requests.get(f['url'],headers={**f['http_headers'],'Referer':m['webpage_url'],'Range':f'bytes={start}-{stop}'},timeout=18)
    if r.status_code==206 and len(r.content)==stop-start+1 and r.headers['Content-Range'].startswith(f'bytes {start}-{stop}/'):return r
    print('status',r.status_code,r.headers.get('Content-Range'),start,stop)
   except Exception as e:print(type(e).__name__)
   time.sleep(i+1)
  raise ValueError((start,stop))
 N=int(fetch(0,65535).headers['Content-Range'].split('/')[-1])
 print('size',N)
 step=2*1024*1024
 out=p/('BV1yRqRB9EuE.'+sys.argv[1]+'.part')
 with cf.ThreadPoolExecutor(max_workers=5) as ex,open(out,'wb') as w:
  for j,r in enumerate(ex.map(lambda n:fetch(n,min(n+step,N)-1),range(0,N,step))):
   w.write(r.content)
   if j%5==0:print(round(w.tell()/N*100,2),'%')
 assert out.stat().st_size==N
 out.rename(p/'BV1yRqRB9EuE.mp4')
