# Academic Brain delivery plan

## Stage 2A · Source library and document processing

Covers milestones 2.1–2.2. Build on the existing course hierarchy and approvals. Keep the source, extracted text and generated material separate. The first implementation covers authorized PDF, DOCX, TXT and Markdown inputs, course-scoped duplicate checks, processing jobs, reviewable evidence, source metadata and links to curriculum topics. Counts in the source library reflect the selected course and last retrieved job status.

Acceptance path for local evaluation

1. Run npm ci and npm run dev. Use the local workspace, create a course and click Upload syllabus. Try one of the original [sample documents](examples/).
2. Confirm usage rights. Inspect extracted text and chunks in Source Library. Return through Curriculum to review and edit the outline. Save edits before leaving. Approve the curriculum and check its topics in Knowledge Brain.
3. In Source Library, add a different document as faculty notes. Inspect its raw text. Use Topic links to approve selected associations. Select a linked topic in Knowledge Brain to retrieve the document.
4. Reopen the source after reload and confirm duplicate uploads to that course are rejected.

Before production use, verify live Firebase identity, bucket and trigger delivery. Complete recovery from interrupted uploads, immutable replacement histories, per-page recovery and larger document processing. Remaining input work includes OCR, PPTX, diagrams, table reconstruction, authorized web import and direct text entry. No embeddings or AI calls are needed for this stage.

## Stage 2B · Search and enrichment

Covers milestones 2.3–2.4. Index access-scoped evidence using versioned embeddings. Combine semantic, keyword, curriculum and source search. Build structured Knowledge Units with level-specific variants, citations and reviewable enrichment. Support manual, source-grounded, AI-assisted and research-assisted generation with batching, model selection, deduplication and usage budgets.

Exit criteria include retrieval tests for exact terms and paraphrases, page-level evidence links, tenant isolation and repeatable enrichment that preserves earlier approved variants.

## Stage 2C · Graph, governance and assistant

Covers milestones 2.5–2.8. Build interactive, searchable relationships across curricula with proposed and verified edges. Add gap and conflict detection, readiness scores, faculty governance, version comparison, a cited assistant and learning paths. Validate end-to-end permissions, latency, scaling, cost and rollback before release.

Exit criteria include safe cross-curriculum traversal, reviewable prerequisites, citations for assistant claims and a complete evaluation of all four demonstration curricula.

## Current data flow and compatibility

Existing course snapshots remain readable. The workspace at studios/{owner} retains course, metadata, outline and approval records. The source ID links the snapshot to a Storage original and Firestore job. Processing outputs live in separate pages and chunks collections beneath the job. Legacy records display their outline with no invented page references. Topic links use unit and topic labels. Renames require fresh review. A new source starts at version 1.

A workspace is the access boundary. All permitted users see all its institutions. Separate customers need separate workspaces. Global sharing and private faculty subspaces are deferred. Editors can change approval fields in the snapshot. An approval records a source or curriculum review and does not certify each extracted chunk. The current 750000 character snapshot ceiling and Firestore size limit still apply. Saving metadata, uploading a file and enqueuing work are separate operations, so failures can leave unlinked records.

Browser mode is for small, trusted fixtures up to 2 MiB. It stores extracted pages and chunks in IndexedDB and curriculum data in localStorage. JSON backups exclude this evidence. A browser reset removes local evidence for the active workspace. Clearing workspace metadata never deletes cloud jobs or originals.

## Cloud rollout

- Follow [Firebase setup](FIREBASE_SETUP.md) and review [access rules](FIREBASE_SECURITY.md). Enable billing, Storage, Functions v2 and Eventarc in a staging project.
- Run npm ci at the root and npm ci --prefix functions. Use npm run prepare-worker before local function emulation. Firebase predeploy copies the shared chunker automatically.
- Confirm region, runtime permissions and existing rules before deploying. Use firebase deploy --project YOUR_STAGING_PROJECT --only "firestore:rules,storage,functions:processStudioSource" after review. No additional composite index is required.
- Set VITE_BRAIN_JOBS=true for the matching Vercel environment only after staging validation. Rebuild the frontend. Use Refresh in Source Library to retrieve progress and import completed results. Signed-in processing is disabled until explicitly enabled.
- See [worker operations](BACKGROUND_JOBS.md) and [chunk behavior](DOCUMENT_INTELLIGENCE.md). The local integration test runs the worker directly with emulator data. It does not deploy or validate Eventarc.

## Checks

Run npm test, npm --prefix functions test, npm run build, npm run smoke and npm run workflow. With Firebase CLI 14.27 and Java 21 run npm run emulator, the Storage suite in FIREBASE_SECURITY.md and npm run integration. The browser workflow generates screenshots under screenshots/. Do not use production data for emulator testing.
