# Class 6 teaching library

In Ready to teach, select Schools → CBSE → Class 6, a subject and a chapter or topic. The application loads a [shared subject pack](./ready6) without a generation request. Publication to production Firebase and expert approval remain pending.

The [coverage register](./class6-coverage.csv) links 188 topic selections in 91 chapters or units to NCERT reading pages. The [manifest](./class6-books.json) records the URL, SHA-256 and page count for each of 117 chapter files. The Social Science introduction and first chapter share one file. Arts includes the integrated project and assessment.

The 4,185 entries are 15 formats for each of 279 selections. They reuse 376 original question and answer pairs, plus 22 mathematics and science investigations. Some activities adapt to individual topics. Chapter packs combine the mapped topics. Mind maps are text outlines. Some instructions remain in English. Coverage follows the application catalogue and has not been independently reconciled against every textbook subheading.

## Verification

The PDF verifier checks local copies against the recorded hashes and page counts. Reading pages are selected by keyword frequency or explicit page number. MuPDF reported an embedded italic font issue during extraction. All 117 files passed the structural and page checks. These checks cannot establish the accuracy of each answer. Review both the teaching content and page references before publication.

All 81 tests passed. Browser tests compared the first worksheet previews across ten subjects with stored content and checked reload without generation for Classes 6 and 7. Existing Class 7 and 8 packs passed reproducibility checks.

## Rebuild

Use Python 3.11 or newer with PyMuPDF and the project Node dependencies. The first command fills the local cache. The shared verifier and generator default to Class 8, so keep the Class 6 argument. The browser check expects port 4467.

```sh
python catalog/ncert-source.py --class6
python catalog/verify-class8.py --class6
node catalog/build-class8.mjs --class6
node catalog/build-class8.mjs --class6 --check
npm test
node catalog/class6.browser.mjs
npm run build
```

Review title-based saved resources for the corrected Mary Kom topic in Urdu before migrating previous records.
