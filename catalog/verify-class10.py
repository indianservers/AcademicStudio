"""Check the cached official curriculum PDFs and locate textbook anchors."""
import pathlib, tempfile, pymupdf, hashlib, json, re, subprocess
root=pathlib.Path(tempfile.gettempdir())
syllabi=root/'studio-syllabi'
books=root/'studio-ncert10'
urls=json.loads((syllabi/'urls.json').read_text(encoding='utf8'))
courses=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""import {directoryRows} from './catalog/explorer-directory.js'; console.log(JSON.stringify(directoryRows.filter(c=>c.board==='CBSE'&&c.grade==='10'&&!['Mathematics','Science'].includes(c.subject))))"""]))
manifest={'syllabi':{},'texts':{}}
for course in courses:
    url=course['reference']
    assert url.startswith('https://cbseacademic.nic.in/')
    file=syllabi/f'cb{urls.index(url)}.pdf'
    with pymupdf.open(file) as pdf:
        assert pdf.page_count>0 and not pdf.is_repaired, file
        manifest['syllabi'][course['subject']]=dict(url=url,pages=pdf.page_count,sha256=hashlib.sha256(file.read_bytes()).hexdigest())
def clean(s):
    return re.sub('[^a-z]','',s.lower())
sources=json.loads(pathlib.Path('catalog/humanities-sources.json').read_text())
for name in ['english','social']:
    rows=pathlib.Path(f'catalog/class10-{name}.txt').read_text(encoding='utf8').splitlines()
    for row in rows:
        code,term,*_=row.split('|')
        file=books/(code+'.pdf')
        assert hashlib.sha256(file.read_bytes()).hexdigest()==sources[code]['sha256']
        with pymupdf.open(file) as pdf:
            pages=[clean(p.get_text()) for p in pdf]
            matches=[i+1 for i,p in enumerate(pages) if clean(term) in p]
            assert matches,(code,term)
            manifest['texts'][code+'-'+term]=dict(url=sources[code]['url'],page=matches[0])
pathlib.Path('catalog/class10-sources.json').write_text(json.dumps(manifest,indent=2),encoding='utf8')

