# CBSE Class 8 resource library · v1

Select Schools → CBSE → Class 8, choose a subject and open a chapter or topic in Ready to teach. The application loads a shared subject file from [ready8](./ready8). Teachers can preview the same materials on repeat visits without generating them again.

| Subject | Chapters or units | Mapped topics |
|---|---:|---:|
| Mathematics | 14 | 14 |
| Science | 13 | 18 |
| English | 5 | 15 |
| Social Science | 15 | 15 |
| Hindi | 10 | 10 |
| Arts | 4 | 19 |
| Physical Education and Well Being | 6 | 9 |
| Sanskrit | 16 | 16 |
| Urdu | 4 | 21 |
| Vocational Education | 7 | 7 |
| Total | 94 | 144 |

The 238 selections each provide 15 formats, giving 3,570 entries. Formats reuse original topic questions and worked answers. Chapter materials combine the mapped topics. Mind maps are text outlines. Practical activities include paper-based investigations. Some instructions remain in English.

The [coverage register](./class8-coverage.csv) links topics to textbook pages. The [source manifest](./class8-books.json) records 126 NCERT files. Page references guide reading. Coverage follows the application catalogue and does not independently establish that every textbook subsection has its own selection.

## Rebuild and check

Run from the project root with Python, PyMuPDF and project dependencies installed. The first command fetches the textbook cache. Review changed source editions before rebuilding.

```sh
python catalog/ncert-source.py --class8
python catalog/verify-class8.py
node catalog/build-class8.mjs
node catalog/build-class8.mjs --check
npm test
npm run build
node catalog/class8.browser.mjs
```

The browser test requires the app on port 4467. All 76 automated tests passed. Browser checks confirmed worksheet previews across ten subjects with no generation and passed Class 9 and 10 regressions. The publication test simulated review and reuse. The build succeeded with a bundle size warning.

Source and structure checks do not certify every answer. Subject experts should review content before approval. The files ship with the application. No production Firebase publication was performed. Check existing title-based resource keys against corrected chapter titles before migrating older saved work.
