"""Verify cached NCERT and CBSE files and locate topic anchors in the chapter PDFs."""
from pathlib import Path
import hashlib, json, pymupdf, subprocess, tempfile, urllib.request
from urllib.parse import urlsplit

root=Path(tempfile.gettempdir())
cache=root/'studio-ncert9'
syllabi=root/'studio-syllabi'
urls=json.loads((syllabi/'urls.json').read_text(encoding='utf8')) if (syllabi/'urls.json').exists() else []
courses=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""import {directoryRows} from './catalog/explorer-directory.js'; console.log(JSON.stringify(directoryRows.filter(c=>c.board==='CBSE'&&c.grade==='9')))"""]))
manifest={'syllabi':{},'texts':{}}
for course in courses:
    url=course['reference']
    assert url.startswith('https://cbseacademic.nic.in/')
    name=f'cb{urls.index(url)}.pdf' if url in urls else Path(urlsplit(url).path).name
    file=syllabi/name
    if not file.exists():
        file=cache/name
        if not file.exists():
            with urllib.request.urlopen(url,timeout=45) as response:
                file.write_bytes(response.read())
    with pymupdf.open(file) as pdf:
        assert pdf.page_count>0 and not pdf.is_repaired, file
        manifest['syllabi'][course['subject']]=dict(url=url,pages=pdf.page_count,sha256=hashlib.sha256(file.read_bytes()).hexdigest())

books=json.loads(Path('catalog/class9-books.json').read_text())
# PDFs combine prose, poems and exercises. Point to the reading, not the later quiz.
kaveri_pages=[7,24,7,26,4,19,10,31,6,21,12,26,3,19,4,16]
def normal(text):
    return ''.join(text.casefold().split())
for name in ['maths','science','english','social','vocational','readers']:
    for position,row in enumerate(Path(f'catalog/class9-{name}.txt').read_text(encoding='utf8').splitlines()):
        if not row: continue
        title,code,term,q,a,second,answer=row.split('|')
        if code=='-': continue
        file=cache/(code+'.pdf')
        assert hashlib.sha256(file.read_bytes()).hexdigest()==books[code]['sha256']
        with pymupdf.open(file) as pdf:
            assert not pdf.is_repaired and pdf.page_count==books[code]['pages'],code
            hits=[normal(page.get_text()).count(normal(term)) for page in pdf]
            assert max(hits)>0,(code,title,term)
            page=kaveri_pages[position] if name=='english' else hits.index(max(hits))+1
            assert hits[page-1]>0,(title,page)
            manifest['texts'][code+'-'+term]=dict(url=books[code]['url'],page=page)
Path('catalog/class9-sources.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf8')

