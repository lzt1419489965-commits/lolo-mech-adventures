from pathlib import Path
import yt_dlp, requests,concurrent.futures as cf, time,subprocess,sys,urllib.parse
sys.stdout.reconfigure(encoding='utf-8')
base=Path(__file__).resolve().parents[1]/'参考'
url='https://www.bilibili.com/video/BV1151hBVEZm/'
dest=base/'急先锋·BV1151hBVEZm.mp4'
if dest.is_file(): sys.exit('Already exists')
with yt_dlp.YoutubeDL({'quiet':True, 'noplaylist':True}) as dl:
    m=dl.extract_info(url,download=False)
    print(m['title'],m['uploader'],m['duration'],[(x['format_id'],x.get('height'),x.get('vcodec'),x.get('filesize')) for x in m['formats']])
    def download(f,fn):
        headers={**f['http_headers'],'Referer':url,'Origin':'https://www.bilibili.com'}
        print(urllib.parse.urlparse(f['url']).hostname)
        def fetch(i,j):
            for t in range(4):
                try:
                    r=requests.get(f['url'],headers={**headers,'Range':f'bytes={i}-{j}'},timeout=18)
                    if r.status_code==206 and r.headers.get('Content-Range','').startswith(f'bytes {i}-{j}/') and len(r.content)==j-i+1: return r
                    print(r.status_code,r.headers.get('Content-Range'),r.content[:70])
                    if r.status_code==403: break
                except requests.RequestException as err:print(type(err).__name__)
                time.sleep(1+t)
            raise ValueError((i,j))
        size=int(fetch(0,65535).headers['Content-Range'].split('/')[-1])
        print('size',size)
        if fn.is_file() and fn.stat().st_size==size:return
        step=2*1024**2
        with cf.ThreadPoolExecutor(max_workers=5) as pool, fn.open('wb') as w:
            for i,r in enumerate(pool.map(lambda i:fetch(i,min(size,i+step)-1),range(0,size,step))):
                w.write(r.content)
                if i%10==0: print(round(w.tell()/size*100,2),'%')
        assert fn.stat().st_size==size
    video=base/'video.part'
    audio=base/'audio.part'
    for fn,isvideo in [(video,True),(audio,False)]:
        for f in reversed(m['formats']):
            if bool(f.get('height'))!=isvideo: continue
            try:download(f,fn);break
            except ValueError:continue
        else:sys.exit('No available stream')
    subprocess.run(['ffmpeg','-v','error','-n','-i',video,'-i',audio,'-map','0:v:0','-map','1:a:0','-c','copy','-movflags','+faststart',dest],check=True)
    video.unlink();audio.unlink()
