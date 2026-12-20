"""Validate local official PDFs and produce a small page index without redistributing text."""
from pathlib import Path
import json, tempfile, hashlib, pymupdf

import sys
grade = 6 if '--class6' in sys.argv else 7 if '--class7' in sys.argv else 8
base=Path(__file__).parent
books=json.loads((base/f'class{grade}-books.json').read_text(encoding='utf8'))
cache=Path(tempfile.gettempdir())/f'studio-ncert{grade}'
anchors={}
for file in sorted(base.glob(f'class{grade}-*.txt')):
    if file.name==f'class{grade}-investigations.txt': continue
    for row in file.read_text(encoding='utf8').splitlines():
        code,anchor,title,q,a,q2,a2=row.split('|')
        assert all([title,q,a,q2,a2]) and q!=q2 and a!=a2, title
        anchors.setdefault(code,set()).add(anchor)
assert set(books)==set(anchors),set(books)^set(anchors)
result={}
for code,terms in sorted(anchors.items()):
    book=books[code]
    assert book['url']==f'https://ncert.nic.in/textbook/pdf/{code}.pdf'
    file=cache/(code+'.pdf')
    assert hashlib.file_digest(file.open('rb'),'sha256').hexdigest()==book['sha256'],code
    with pymupdf.open(file) as pdf:
        assert pdf.page_count==book['pages'] and not pdf.is_repaired,code
        pages=[' '.join(page.get_text().lower().split()) for page in pdf]
        result[code]={}
        for term in sorted(terms):
            if term.isdigit():
                page=int(term)
            else:
                scores=[s.count(term.lower()) for s in pages]
                assert max(scores)>0,(code,term)
                page=1+scores.index(max(scores))
            assert 1<=page<=len(pages),(code,term)
            result[code][term]=page
(base/f'class{grade}-pages.json').write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n',encoding='utf8')
print('Verified',len(result),'NCERT files')

