# PHASE 4 TESTING

## Reproduce the browser demonstration

Install dependencies with npm ci and use a machine with Chrome. Run npm run build, npm test and npm run exam. The browser harness opens the default course, creates a blueprint and checks the generated paper. It then loads a synthetic mathematics course in an isolated browser profile. Synthetic questions pass through the real bank transitions for test purposes. No production approvals are implied.

The harness checks supply, assembles four sets, pins and replaces questions, regenerates unlocked items, edits the marking scheme, returns a submission, revises the instructions, approves and locks locally, schedules a local release, reloads and exports all sets. It checks a 390-pixel viewport. Outputs are generated under screenshots/phase4 including synthetic-exams.zip. The archive contains teacher answers.

## Results

39 application tests and five worker tests passed. Production build passed with a chunk-size warning. npm run exam, npm run smoke, npm run bank and npm run workflow passed. Firestore and Authentication emulator tests passed for staff isolation, immutable snapshots, missing seal, owner-only scheduling, wrong recipient, future access denial, membership and withdrawal. Storage and ingestion emulator tests also passed. Run npm run emulator with Firebase CLI and Java to repeat rules checks. The final rules test used isolated ports because an existing emulator held the defaults.

Four 12-mark sets each offered seven items and required four answers. All six pairs had zero shared items and zero difference in estimated time. All 16 Word previews passed block text checks. All 16 PDF samples fit one page. See PRINT_LAYOUT_VALIDATION.md.

## Observations in milliseconds

Node 24.22.3, Intel Core i5-12400F. npm run benchmark:exam measures the median of 21 in-memory runs using synthetic candidate records. Full feasibility uses the same solver as four-set assembly. Stock measures only the preliminary inventory pass.

| Candidates | Blueprint | Stock | One set | Four sets | Revalidate four |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 0.002 | 0.057 | 0.459 | 1.448 | 0.993 |
| 1,000 | 0.001 | 0.451 | 1.167 | 2.172 | 1.448 |
| 5,000 | 0.001 | 2.054 | 4.582 | 6.397 | 3.506 |

Chrome took 192 ms from click to the ZIP download event for 16 Word files. Rendering all 16 PDFs took 732 ms in aggregate. These numbers exclude production networking, worker startup in the solver benchmark and physical printing. No AI calls were made. Production Firestore traffic and cost were not measured. No live Firebase deployment or native Word inspection was performed.
