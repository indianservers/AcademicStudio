# Class 10 resource library v1

The shared application catalogue in ncert10.json contains original English resources for the 14 Mathematics and 13 Science chapter paths and 57 topic paths in Academic Studio. Fourteen extra topic names and the Linear Equations chapter alias support older courses. There are 99 selections with 15 entries each. This inventory measures the current mapping. It does not establish coverage of every textbook subsection.

Each NCERT-based card is available from the application bundle. Published Firestore releases take precedence. In Administration → Review & publish, preparing missing drafts for matching scopes uses these entries without provider calls. Only an authorized reviewer should approve releases. Each publication uses the existing versioned Firestore and Storage workflow. No production import or publication was run.

## Rebuild and review

From the repository root on Windows with Python, PyMuPDF, curl.exe and Node 24 installed, run:

    python catalog/ncert-source.py
    node catalog/build-ncert.mjs --check
    node --test catalog/ncert.test.js

The Python script caches official chapter PDFs in the temporary studio-ncert10 folder. It writes the source manifest with SHA-256 digests and page counts. For a new edition, use an empty cache and review source changes before replacing the catalogue. Page numbers are one-based within each chapter PDF. The generator selects a page by frequency of a topic search term. These are navigation aids and require human review. The practice questions and model answers are original. Practical manuals use paper investigations.

Edit the lesson notes and ncert practice files, run node catalog/build-ncert.mjs without --check to regenerate, then review changes. Before approving, check the cited passage, independently solve both exercises, confirm scope and difficulty, and inspect student exports for answer leakage. The automated tests cover integrity, page bounds, answer-key consistency and library reuse. They cannot certify academic accuracy.

