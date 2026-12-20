# CBSE Class 9 shared resource library

[Subject coverage and CBSE links](./class9-coverage.csv) · [NCERT chapter manifest](./class9-books.json) · [Syllabus checks and reading anchors](./class9-sources.json)

All 74 CBSE Class 9 subjects in the current application have 15 saved formats at each of 364 mapped units and 589 topics. The 14,295 entries are format variants built from original examples, paired questions and answer guides. Chapter packs combine their topic cases. Similar skill units across subjects reuse cases.

| Source label | Selections | Format entries |
| --- | ---: | ---: |
| NCERT-based | 258 | 3,870 |
| Syllabus practice | 695 | 10,425 |

Mathematics, Science, English and Social Science have NCERT links at every mapped selection. Coverage refers to the application's syllabus units. These need not correspond one-to-one to textbook chapters. Other subjects use a combination of linked readings and practice based on the mapped curriculum. A whole unit receives the NCERT label only when every topic has a reference.

## Review limits

The source checker opened the 74 linked CBSE syllabi, recorded their digests and checked the referenced NCERT chapter files against a 96-file download manifest. PDF page references identify a relevant reading by term frequency or a selected Kaveri reading page. They are navigation aids. A page match cannot establish that every claim or exercise is correct. PyMuPDF reported a font warning for NotoSerif-Italic during extraction. All required anchor checks passed.

Six music subjects retain the catalogue's 2025–26 CBSE source links. Language skill examples often use English and are shared across courses. Prescribed literature, translations, vocational practical assessments and current-year subject requirements still need specialist review. The practical format is a paper investigation. The mind map is a text outline. These resources are not certified NCERT publications.

## Storage and verification

The application imports one [stored subject file](./ready9) at a time through [the catalogue index](./ready9-index.json). Approved Firestore records take priority. Reviewers can prepare missing editorial drafts using the stored bodies without calling an AI service on matching selections. Existing publication permissions and versioning apply. No production writes or deployment were performed.

Run from the repository root with Node 24. The browser test uses the local server on port 4467 or STUDIO_URL.

    node catalog/build-class9.mjs --check
    node --test catalog/class9.test.js
    node catalog/class9.browser.mjs
    node catalog/class10.browser.mjs
    node publication.browser.mjs
    npm test
    npm run build

To refresh source evidence with Python and PyMuPDF, run python catalog/ncert-source.py --class9 followed by python catalog/verify-class9.py. The scripts use temporary studio-ncert9 and studio-syllabi caches and retrieve missing PDFs. Review digest changes before rebuilding with node catalog/build-class9.mjs. No full textbook files are included in the shared library.
