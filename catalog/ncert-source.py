"""Fetch official chapter files into a local cache. Never redistribute textbook text."""
import concurrent.futures, tempfile, pathlib, subprocess, pymupdf, hashlib, json
import urllib.request, time, threading
pdf_lock = threading.Lock()
def download_ranges(url, pending):
    offset=0
    size=None
    with pending.open('wb') as stream:
        while size is None or offset<size:
            for attempt in range(4):
                try:
                    req=urllib.request.Request(url,headers={'Range':f'bytes={offset}-{offset+999999}'})
                    with urllib.request.urlopen(req,timeout=25) as resp:
                        if resp.status!=206 or not resp.headers['Content-Range'].startswith(f'bytes {offset}-'):
                            raise ValueError('Invalid range response')
                        size=int(resp.headers['Content-Range'].split('/')[-1])
                        data=resp.read()
                        if not data: raise ValueError('Empty segment')
                        stream.write(data)
                        offset+=len(data)
                        break
                except Exception:
                    if attempt==3: raise
                    time.sleep(1+attempt)
    if offset!=size: raise ValueError('Incomplete PDF')
cache = pathlib.Path(tempfile.gettempdir()) / 'studio-ncert10'
cache.mkdir(exist_ok=True)
def fetch(code):
    section = 'vocational' if code[:5] in {'iees1','ieeo1','ievc1','ieva1','ievt1'} else 'textbook'
    url = f'https://ncert.nic.in/{section}/pdf/{code}.pdf'
    file = cache/(code+'.pdf')
    if not file.exists() or b'%%EOF' not in file.read_bytes()[-512:]:
        pending=file.with_suffix('.'+section+'.part')
        if '--class9' in sys.argv:
            download_ranges(url,pending)
        else:
            subprocess.run(['curl.exe','-fsSL','--retry','2','--max-time','60',url,'-o',str(pending),'--retry-all-errors'],check=True)
        if b'%%EOF' not in pending.read_bytes()[-512:]:
            raise ValueError('Incomplete PDF '+code)
        pending.replace(file)
    with pdf_lock, pymupdf.open(file) as book:
        pages = [' '.join(p.get_text().split()) for p in book]
        (cache/(code+'.txt')).write_text('\n'.join(pages), encoding='utf8')
        return code,dict(url=url,sha256=hashlib.sha256(file.read_bytes()).hexdigest(),pages=len(pages))
import sys
if '--class9' in sys.argv:
    cache = cache.parent/'studio-ncert9'
    cache.mkdir(exist_ok=True)
    books={'iemh1':8,'iemh2':6,'iesc1':13,'iebe1':8,'iest1':9,'iest2':6,'iees1':5,'ieeo1':5,'iehp1':6,'iekv1':12,'ihga1':2,'ihsh1':2,'iuju1':2,'ievc1':5,'ieva1':4,'ievt1':3}
    codes=[prefix+str(i+1).zfill(2) for prefix,n in books.items() for i in range(n)]
    def attempt(code):
        try:
            return fetch(code)
        except Exception as error:
            print(code,error,flush=True)
            return code,None
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        sources=dict(pool.map(attempt,codes))
    pathlib.Path('catalog/class9-books.json').write_text(json.dumps({k:v for k,v in sources.items() if v},indent=2))
    sys.exit(int(None in sources.values()))
if '--readers' in sys.argv:
    codes=['jhks101','jhks108','jhkr101','jhsp101','jhsp108','jhsy101','jhsk101','jhsk102','jehp101','jehp102','jehp103']
    with concurrent.futures.ThreadPoolExecutor(2) as pool:
        sources=dict(pool.map(fetch,codes))
    pathlib.Path('catalog/readers-sources.json').write_text(json.dumps(sources,indent=2))
    sys.exit()
if '--humanities' in sys.argv:
    codes=[prefix+str(i+1).zfill(2) for prefix,n in [('jeff1',9),('jefp1',9),('jess1',7),('jess2',5),('jess3',5),('jess4',5)] for i in range(n)]
    with concurrent.futures.ThreadPoolExecutor(2) as pool:
        sources=dict(pool.map(fetch,codes))
    pathlib.Path('catalog/humanities-sources.json').write_text(json.dumps(sources,indent=2))
    sys.exit()
with concurrent.futures.ThreadPoolExecutor(5) as pool:
    sources=dict(pool.map(fetch,[prefix+str(i+101) for prefix,n in [('jemh',14),('jesc',13)] for i in range(n)]))
pathlib.Path('catalog/ncert-sources.json').write_text(json.dumps(sources,indent=2))

