# PHASE 3 TESTING

Run npm ci, npm run build, npm test and npm run bank. With Chrome installed, run $env:TEST_EMBEDDINGS="1"; npm run workflow in PowerShell, then npm run smoke. The embedding test downloads MiniLM on first use. Install worker dependencies under functions before npm --prefix functions test.

Observed 31 passing application tests and five passing worker tests. Build completed with a chunk size warning. Bank, workflow with embeddings, and smoke passed. The Firebase emulator run passed role isolation, staff restrictions, uploads, queue processing and publication. Production Firebase and paid OpenAI calls remain untested.

## Local demonstration

Run npm run dev and open Question Bank in the sample course. Add a Numerical question with text Solve 2x + 5 = 17. and key 7. Save, reload, inspect and run validation. Use Solve supported maths, save the revision, validate, submit, comment, approve and publish. Select it in Explorer, save a collection and export student JSON. bank-smoke.js also imports a numbered paper and creates template instances.

workflow.js creates a course, uploads original climate notes, approves knowledge, generates and publishes an extractive question and finds Monsoon by semantic query. It creates notes and a diagram, approves them, and checks SVG and PPTX downloads. It checks the file signature and size, without opening PowerPoint. Screenshots are in screenshots/bank.png, verification.png, question-semantic.png and content-studio.png.

## Synthetic timings

Run npm run benchmark:bank. Node 24.22.3 on Intel Core i5-12400F. Milliseconds in memory. Means of ten calls except import, which is a single 100-item JSON parse, sanitize and insert. Grid is a status and level filter plus slicing. Generation makes 30 seeded instances. Verification includes a duplicate scan.

| Initial rows | Keyword | Grid | Verify | Generate | Import |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 0.117 | 0.012 | 0.285 | 0.244 | 0.675 |
| 1,000 | 0.708 | 0.025 | 0.551 | 0.131 | 0.389 |
| 5,000 | 3.853 | 0.070 | 2.062 | 0.120 | 0.663 |

Each planted copy produced one exact match. Adding a draft changed two staff documents plus the parent update. These are serialized deltas. No Firestore billing, network throughput, UI rendering cost or AI consumption was measured.
