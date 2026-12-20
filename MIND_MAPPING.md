# Academic Studio · Mind Mapping Canvas

## Using the editor

Open **Tools → Mind Mapping Canvas** in the course you want to teach. The course selector stays in the existing Academic Studio shell. Close the canvas with the back arrow before switching courses. The older Visual Studio editors and their saved copies are unchanged.

- Choose the full subject, a chapter or an individual topic in the source selector. Subject coverage uses the current course's syllabus topics. The graph joins Academic Brain concepts by ID and includes approved edges. A matching title without an ID is a coverage heuristic. A match does not certify accuracy.
- **New** accepts indented notes and 15 editable starting structures. **PDF source** accepts multiple searchable PDFs, pages and existing course sources. Review or trim extracted text. A direct upload creates a source map. Select **Generate with AI** for concept extraction. Text extraction is local. Signed-in direct uploads also archive the original in the course's map storage.
- Drag nodes to position them. Hold Alt to drag descendants. Use Shift to select multiple nodes, Space to pan and the rectangle tool to select an area. Connect starts at the current selection. Select a destination and edit the label or use Connections to reverse or remove the link. Structural parents are changed through Reparent.
- The inspector edits content, colors, appearance, references, formula LaTeX, notes, questions, images and verification. Use vertical bars for table cells and line breaks for rows. For video nodes use an HTTPS URL in the description. Double-click an attached image to enlarge it.
- **Academic Brain** links concepts by keyword or optional semantic search using the existing embedding worker. **Suggestions** lists related concepts for manual acceptance. These operations leave approved source knowledge unchanged.
- **Question Bank** creates a draft from the selected node. **Generate drafts** uses the existing batch pipeline on a linked, approved knowledge unit and previews drafts. Both routes retain faculty review before downstream examination use.
- Use **Library** for folders, drafts, templates, favorites, archival, versions, copies and course access. Version history checkpoints the previous saved state on major operations. Use **Name version** to checkpoint a specific state. The library is scoped to the current course. Favorites and recent-open timestamps are browser preferences.
- **Present** uses a working copy. Step through concepts, hide or reveal labels and open details. Escape exits. The approved source graph is unchanged by practice.
- **Export** offers PDF, PNG, SVG, JSON, Markdown, OPML and DOCX. Choose the whole map or one branch. Viewport capture is for visual formats. Print options include A3/A4 and orientation. Reduce descriptions or enlarge cards when the exporter reports overflow. JSON is an editable graph backup. Import removes external asset pointers, concept IDs, verification and discussions. Store original image files separately.
- Tab inserts a child, Enter a sibling, F2 renames and Delete removes a branch. Ctrl plus S, Z, Shift-Z, D, F, A, C, X or V save, undo, redo, duplicate, find, select all, copy, cut or paste. The same commands support Command on macOS. Use ordinary text shortcuts in fields. Keyboard focus on a toolbar button preserves normal button behavior.

## Configuration and migration

This module follows the existing Vite JavaScript application. It uses a lazy-loaded DOM/SVG renderer, D3 hierarchy and force layouts, a worker for large layout switches, KaTeX, IndexedDB and the Firebase SDK. The shared graph schema lives in functions/map-schema.js. No conversion to React or new Firebase project is required.

1. Install with Node 24 using `npm ci` and `npm ci --prefix functions`. The existing Functions runtime targets Node 22. Use `npm run dev` for a local workspace. Do not enable deployment for local verification.
2. Use the existing Firebase configuration described in FIREBASE_SETUP.md. Cloud operation depends on the checked-in Firestore and Storage rules and the four function exports in functions/index.js. Only an authorized release should apply them. The app uses the default Functions region. For cross-origin image reads configure bucket CORS for the actual Studio origin. The map catalog and history sort by updated descending using standard single-field indexes. No composite index is needed.
3. Configure OPENAI_API_KEY as a Firebase Functions secret, AI_ALLOWED_UIDS as comma-separated approved user IDs in the Functions environment, and optionally AI_MODEL and MAP_IMAGE_MODEL. The defaults are gpt-4.1-mini and gpt-image-1. Configure the existing /api/draft separately for AI-assisted bank batches. Only use authorized educational content. AI generation sends the selected text, settings, notes and up to five matching references. The model returns JSON. The server validates topology, citations, response size and counts before making it available for review. Citation bounds cannot verify the meaning of a claim. Text generation creates image briefs. **AI illustration** separately requests and previews an image for the selected concept.
4. To use App Check, register the web app and supply VITE_MAP_APP_CHECK_SITE_KEY for reCAPTCHA v3. Enable MAPS_APP_CHECK=true in the Functions environment only after valid tokens reach the service. Enforcement on other Firebase products is a separate project setting. No production configuration was changed.
5. Local maps live in the studio-maps IndexedDB database, separate from Studio workspace backups. The existing course bankId binds the map library to the course. Preserve it during migrations. Save an old course once in the existing workspace to persist the ID. A seeded owner workspace is initialized on its first cloud save. Existing Visual Studio maps remain accessible in the earlier editor. There is no automatic conversion of those copies or migration of browser maps to Firebase.
6. An owner must grant workspace membership first, then use **Library → Course access** for a specific member UID. Course editor access requires an Editor workspace role as well. Owner-only actions include granting access, approving and deleting saved cloud maps. The workspace boundary remains important. The wider Studio workspace shares course data across its member institutions. Use separate owner workspaces for institutions requiring strict isolation. Granting a course viewer exposes the course map library, including drafts, references and assets. Do not use it as an approved-only student release channel.

## Storage and synchronization

- Firestore stores metadata and immutable checkpoints under `studios/{owner}/mapCourses/{bankId}`. Subcollections include access, catalog, maps, generation and audit. Map subcollections hold versions, blocks and presence. Writes go through writeMindMap with revision preconditions. Catalog listeners refresh clean clients. A conflict requires reopening or saving a copy. This is optimistic concurrency at map granularity. It does not merge simultaneous edits.
- Small graphs are serialized inside a validated record. Above 750,000 bytes the callable splits the graph into versioned blocks. The cloud limit is under 4,000,000 serialized bytes, 5,000 nodes and 15,000 extra edges. A graph can hit the byte limit earlier. Use branch exports or split very rich maps.
- Storage uses the same owner/course path and documents or assets prefixes. PDFs are capped at 15 MB, images at 6 MB. Uploads are compressed and content-addressed. AI images use generated IDs. Cloud delete removes catalog visibility and leaves a tombstone. Archived source files, historical blocks and assets require a retention policy. Do not purge assets referenced by revisions.
- Local edits update immediately. Saves debounce for 950 ms. Pending cloud saves are written to IndexedDB before the callable. Reconnect retries active edits. Reopening offers recovery of a queued draft. A failed initialization, unavailable browser storage or an interrupted debounce can prevent recovery. This is limited offline recovery. A cold start still needs access to the signed-in workspace.
- Jobs use the existing workspace identity. The callable accepts bounded source text and labels, with no server-side lookup of arbitrary client paths. The trigger rechecks membership and allowlisting, applies structured validation and records text tokens or image counts. Quotas charge one unit per generation and five per image, capped at 30 per user per workspace and 150 per workspace per UTC day. A repeated job ID does not charge twice. Cancellation prevents final application but cannot guarantee cancellation of a provider request already sent. Transient server errors get bounded retries. Configure billing controls and retention for job results before release.

## Verification report

All runs used synthetic material, local storage or the demo-studio emulators. No production Firebase writes, deployment or live AI calls were performed.

| Check | Outcome |
| --- | --- |
| `npm run build` | Passed. Vite still reports large application bundles. |
| `npm test` | 39 existing tests passed |
| `npm run maps:test` | Seven tests passed for traversal, cycles, graph editing, layout switching, history, AI shape validation, coverage and Academic Brain links |
| `npm run smoke` and `node visual-smoke.js` | Existing app and Visual Studio workflows passed |
| `npm run maps:browser` | Chrome passed chapter selection, branch editing, dragging, layouts, save, reload, revision restore, undo/redo, seven downloads, JSON re-import, searchable PDF intake, image upload, draft creation and presentation controls |
| `npm run maps:rules` | Auth, Firestore and Storage emulators passed positive and negative access tests, revoked grants, publication protection, server graph validation, stale writes, job quota and idempotency. A multilingual 5,000-node checkpoint round-tripped through blocks. The callable handlers ran against emulated data. No AI worker ran in this suite. |
| `npm run maps:cloud` | Chrome with anonymous emulator sign-in and real emulated callable saved, reopened after reload and synchronized an autosaved change from another tab under the same account. Production Google OAuth and live multi-account coediting were not exercised. |
| `npm run maps:benchmark` | Results below. The script updates mind-mapping/measurements.json. |

The browser tests use installed Chrome. The Firebase scripts require Java 21, available emulator ports and the Firebase CLI specified by npm scripts. The host ran Node 24, so the emulator used Node 24 instead of the target Node 22. App Check was disabled in the emulator runs.

### Measured performance

Chrome 158.0.8127.108, 1440 × 900 desktop, one run per size with synthetic five-way trees. Layout is a synchronous radial arrangement. Fit time includes initial rendering and two animation frames. Zoom measurements include two animation frames per sample and average eight zoom operations. The first size includes cold initialization costs. These timings do not measure richly illustrated nodes, network access, touch latency or worst-case layouts. At low zoom the last two sizes use compact shapes in place of full cards.

| Nodes | Layout ms | Fit ms | Mean zoom ms | Slowest zoom ms |
| ---: | ---: | ---: | ---: | ---: |
| 25 | 1.0 | 210.2 | 45.8 | 133.3 |
| 100 | 0.4 | 71.4 | 32.5 | 33.4 |
| 250 | 0.5 | 30.5 | 33.3 | 33.5 |
| 1,000 | 2.5 | 43.1 | 36.1 | 49.9 |
| 5,000 | 8.3 | 191.3 | 35.0 | 51.2 |

### Remaining release work

- Verify real text and image generation, scientific accuracy, translation fidelity, job cancellation, provider errors, and reviewed outputs in a separately authorized development project. The provider path is implemented but untested against live credentials. Confirm semantic model downloads and run real-device accessibility and tablet tests.
- The PDF workflow handles searchable PDFs. No scanned-page OCR adapter or dedicated rendered page viewer is included. The generation request is bounded to 300 passages and 90,000 characters. Larger documents require page ranges. Source references are labels and concept links, not a complete, independently verified provenance ledger. Direct PDF storage is separate from publishing to the Academic Brain.
- Course-level access extends existing Owner, Editor and Viewer roles. Separate student groups, approved-only sharing, personal student copies, independent reviewer permissions and per-map invitations are not implemented. Presence is approximate. Simultaneous edits are rejected at revision boundaries. Review deployment rules, audit retention and membership revocation before release.
- Full offline synchronization across devices, background job recovery after worker termination, automated asset garbage collection, a reusable approved illustration gallery and cost accounting beyond usage counters are outstanding.
- Practice supports reveal and recall. Matching, relationship reconstruction, graded practice and comprehensive screen-reader tree navigation need more work. Bilingual editing and manual AI suggestions require teacher review. A single accepted AI operation rolls back as one history entry.
- Export tests check downloads, nonempty files, a PDF signature and JSON round-trip. The visual exporter uses a simplified vector layout and raster PDF rendering. DOCX and Markdown are structured notes. Rich formulas, long descriptions, all script combinations and image fidelity still require manual QA. The JSON format excludes image bytes. The imported graph cannot retrieve arbitrary external assets.

