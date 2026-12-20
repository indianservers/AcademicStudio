# CBSE Class 7 shared resources

Choose Schools → CBSE → Class 7 and open a chapter or topic in Ready to teach. Each subject loads from [ready7](./ready7) without an AI request. The shared files travel with the application build. No production Firebase publication or expert sign-off has taken place.

The [coverage register](./class7-coverage.csv) lists 140 mapped topics in 99 chapters or units from ten subjects. The 239 selections each have 15 formats. These 3,585 entries reuse two original question and answer pairs per topic with 27 additional mathematics and science investigations. Chapter resources combine their topic material. Mind maps are text outlines. Some instructions remain in English.

The [manifest](./class7-books.json) lists 124 NCERT PDFs with hashes and page counts. Pages are reading anchors selected manually or by term frequency. The verifier checks file integrity and page bounds. Tests check catalogue coverage, reopening, answer-key consistency and reference links. Browser checks compare a worksheet preview in each subject with its stored content. These checks cannot establish academic correctness or that every textbook subheading has an individual entry.

## Rebuild

Use Python 3.11 or newer with PyMuPDF and the project's Node dependencies. The shared Class 8 scripts accept a Class 7 switch. Review changes to textbook editions and any saved resources keyed by a renamed topic before publishing.

```sh
python catalog/ncert-source.py --class7
python catalog/verify-class8.py --class7
node catalog/build-class8.mjs --class7
node catalog/build-class8.mjs --class7 --check
npm test
npm run build
node catalog/class7.browser.mjs
```

The browser check uses port 4467 by default.
