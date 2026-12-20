# CBSE Class 10 shared teaching resources

This release extends the existing Mathematics and Science library. It covers the other 83 subjects listed by Academic Studio. There are 431 mapped chapter or unit selections and 656 topic selections. Each selection has 15 stored formats. These are formatted teaching resources built from a smaller collection of original cases, worked examples and answer keys. Topic and chapter versions may use the same examples.

| Resource source | Selections | Format entries |
| --- | ---: | ---: |
| NCERT-linked examples | 94 | 1,410 |
| CBSE syllabus practice | 993 | 14,895 |
| Total | 1,087 | 16,305 |

## Using the library

Select a Class 10 subject and a chapter or topic in Ready to teach. NCERT-based cards link to a chapter PDF and page. Syllabus practice links to the CBSE curriculum PDF for the subject. Only previously approved releases display the reviewed badge. Each subject loads separately. Bulk draft preparation reuses stored bodies on exact chapter and topic matches, without model calls. A renamed or newly added selection may have no matching pack.

The shared files in [ready10](./ready10) and [subject index](./ready10-index.json) are application assets. Firestore and Storage publication requires an authorized reviewer in Administration. There was no production publication or paid generation.

## Evidence and remaining review

- [Official sources](./class10-sources.json) records CBSE PDF URLs, lengths and SHA-256 digests, together with English and Social Science reading anchors. [Humanities](./humanities-sources.json) and [additional readers](./readers-sources.json) record NCERT PDF digests.
- The English literature and Social Science mappings use 40 NCERT chapter files. Hindi A and B, Sanskrit and physical education include selected examples in broad units. They do not cover every prescribed text. Page references give reading context and may not establish every claim in a model answer.
- Syllabus practice uses original cases and question reconstruction. Shared skills may reuse a case in several subjects. Some language resources use English instructions or examples. These need language-specific review. Paper investigations are classroom exercises, not equipment-based practicals.
- Catalogue coverage is not exhaustive textbook coverage. Before approval, check each chapter against its prescribed edition, confirm the language, solve the questions independently, inspect student exports and confirm that the examples and marking guides are appropriate. Automated checks do not certify correctness.

## Reproducibility

Run from the repository root with Node 24. The saved source manifests are sufficient to rebuild the resources.

    node catalog/build-class10.mjs --check
    node --test catalog/class10.test.js
    node catalog/class10.browser.mjs

The browser test expects the local app at port 4467. After editing the class10 text files, omit --check to rebuild the stored library.

For source checking on Windows with PyMuPDF and curl, run python catalog/ncert-source.py --humanities and python catalog/ncert-source.py --readers. Then run python catalog/verify-class10.py with the existing studio-syllabi cache under the system temporary folder. This cache uses urls.json and cbN.pdf, with N the zero-based URL index. Check for source digest changes before accepting a new edition. No full textbook PDFs are redistributed.

