"""Index curriculum terms on explicitly class-labelled CBSE language pages.
Usage: python catalog/index-syllabus.py CACHE
CACHE contains urls.json and cb{zero-based URL index}.pdf. Requires PyMuPDF.
"""
import json
import re
import sys
from pathlib import Path
import pymupdf

root = Path(__file__).parent
cache = Path(sys.argv[1])
urls = json.loads((cache / "urls.json").read_text(encoding="utf-8-sig"))
records = json.loads((root / "school-mappings.json").read_text(encoding="utf8"))
terms = json.loads((root / "language-paths.json").read_text(encoding="utf8"))
grades = {"IX":9, "X":10, "XI":11, "XII":12}
grade_marker = re.compile(r"\bclass\s*[-:–—( ]*\s*(IX|XII|XI|X|9|10|11|12)\b",re.I)
index = {}
for m in records:
    if m["board"] != "CBSE" or m["group"] != "Languages" or m["url"] not in urls:
        continue
    file = cache / f"cb{urls.index(m['url'])}.pdf"
    if not file.exists():
        continue
    with pymupdf.open(file) as document:
        found = {}
        for page in document:
            text = " ".join(page.get_text().lower().split())
            markers = {grades.get(s.upper(),s) for s in grade_marker.findall(text)}
            if {int(x) for x in markers} != {int(m["grade"])}:
                continue
            if re.search(r"\b(?:ix|xi)\s*[-–/&]\s*(?:x|xii)\b",text):
                continue
            for section,paths in terms.items():
                for term in paths:
                    if re.search(r"\b"+re.escape(term)+r"\b",text):
                        found.setdefault(term,page.number+1)
        if found:
            index[m["id"]] = found
(root / "language-pages.json").write_text(json.dumps(index,indent=2),encoding="utf8")
print(len(index), "mappings")

skill_index = {}
for m in records:
    if m["board"] != "CBSE" or m["group"] != "Skill education" or m["url"] not in urls:
        continue
    file = cache / f"cb{urls.index(m['url'])}.pdf"
    if not file.exists():
        continue
    numeral = {9:"i",10:"ii",11:"iii",12:"iv"}[int(m["grade"])]
    with pymupdf.open(file) as document:
        for page in document:
            text = " ".join(page.get_text().lower().split())
            if (all(w in text for w in ["communication skills","entrepreneurial","management skills"])
                and ("technology skills" in text or "ict skills" in text)
                and re.search(r"green skills\s*[-–:]?\s*"+numeral+r"\b",text)):
                skill_index[m["id"]] = [int(m["grade"]),page.number+1]
                break
(root/"skill-pages.json").write_text(json.dumps(skill_index,indent=2),encoding="utf8")
print(len(skill_index),"employability sections")
