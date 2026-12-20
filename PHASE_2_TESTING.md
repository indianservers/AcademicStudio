# Phase 2 verification

## Executed locally

- npm run build produced the Vite production bundle.
- npm test passed 23 tests, including multi-parent ordering, cycle prevention, stale reviews, workspace and source filtering, version replacement, citation bounds and topic-level readiness.
- npm --prefix functions test passed 5 worker tests with simulated backend adapters.
- npm run smoke and node visual-smoke.js passed in Chrome. The visual-tools fixture explicitly confirms usage rights for its generated PDF.
- npm run workflow passed in Chrome at desktop and mobile widths. The extended run with TEST_EMBEDDINGS=1 also passed. It used a synthetic postgraduate course, PDF, DOCX, text and linked faculty notes. It exercised upload, review, topic approval, hybrid search, knowledge drafting, approval, graph suggestions, link review, persistence after reload, recommended order, grounded answer and citation navigation. The workflow captures screenshots in screenshots/.
- npm run semantic tested the real MiniLM provider. One clean-profile run took 10.676 seconds including model download and initialization. The next hybrid query took 75 ms on four eligible records. Network and device performance affect these numbers.
- Firebase emulators passed identity, membership, revision, job transition and output isolation checks plus Storage read, write and size rules. The integration suite used a real emulator upload and invoked the worker directly before reading and publishing results. Test commands are in FIREBASE_SECURITY.md and ACADEMIC_BRAIN_ARCHITECTURE.md.
- npm run benchmark used 4 synthetic institutions in a single workspace, 16 course outlines, 1600 topics and 1440 links. Local Node medians over 11 iterations were 2.85 ms to construct the graph and count readiness, 0.25 ms for a 10-topic path, 11.09 ms for collection and keyword indexing, and 2.73 ms for a query. This excludes rendering, document downloads, embedding inference and cloud latency.

## Unverified or pending

No production deployment, live Google sign-in, production Firestore/Storage/IAM check, automatic Eventarc delivery or paid OpenAI generation was executed. The emulator verifies separation between owner workspaces. It does not establish separate access controls for institutions sharing one workspace. The workflow uses local storage and tests server behavior separately. Live cost accounting, production load, adversarial model behavior and independent multi-role approval remain unverified.
