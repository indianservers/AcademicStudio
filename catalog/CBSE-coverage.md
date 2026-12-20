# CBSE study outlines

The [coverage register](./cbse-coverage.csv) lists one row per class and subject. Counts describe linked teaching material. A study unit may group several textbook lessons or cover one part of a syllabus. Topics, subtopics and concepts are suggested learning paths. They need teacher review, particularly multilingual labels, prescribed readings, optional material and assessment scope. Counts include repeated skills across courses.

## Sources and gaps

- Classes 1–8 use the [NCERT textbook selector](https://ncert.nic.in/textbook.php) and book contents. For some subjects, including languages and arts, lessons appear as topics within a unit.
- Classes 9–12 use the [CBSE curriculum](https://cbseacademic.nic.in/curriculum_2027.html), [skill education](https://cbseacademic.nic.in/skill-education-curriculum.html) and selected NCERT contents. Language skills indexed by term still need prescribed textbook and lesson mapping. Vocational outlines cover selected skills, with detailed practical coverage pending.
- Class 9 music uses six [2025–26 syllabi](https://cbseacademic.nic.in/curriculum_2026.html) because the corresponding 2026–27 links were unavailable. Other CBSE-linked PDFs may also carry older session labels, including Class 11 Shorthand Hindi. Check the linked edition before approval.
- No entry is certified as exhaustively checked against every textbook page, competency or current board examination requirement.

## Local workflow

Use All resources and select a class and subject. Expand a chapter to inspect the study guide. On existing courses, Add missing content appends matching material and preserves existing notes and progress. Review differently spelled or renamed chapters for duplicates.

Keep the original PDFs outside the repository. For optional re-indexing, install PyMuPDF and run `python catalog/index-syllabus.py CACHE` using a directory with a JSON array of official PDF URLs in urls.json and their corresponding cb0.pdf, cb1.pdf and subsequent files. Check for incomplete downloads and review the resulting changes in language-pages.json and skill-pages.json. Review the hand-authored mappings separately in cbse-outlines.js and skill-paths.js.

Regenerate with `node catalog/cbse-coverage.mjs` and `node catalog/build.js`. Verify with `npm test`, `npm run build` and `node catalog/directory.browser.mjs` against the local app on port 4467. Tests check structure and workflows. Academic accuracy requires a separate source review.
