# Academic Studio

Use Node 24. Run npm ci, npm test, npm run build and npm run smoke (requires Chrome). Run npm run dev for local browser storage. Demo data is created on first use. Settings → Start fresh clears the active workspace and retains one course to edit. Export JSON before resetting. Only restore trusted Studio backups.

## Academic workflow

Choose Add course. Use the four dashboard segments for reporting and select institution, affiliation and programme level independently. Nursery, LKG, UKG and classes 1–12 appear as suggestions. Enter a programme or qualification name for tertiary education. Record the state, university or awarding body separately. These fields guide labels, AI context and document headings. No official board curricula are bundled.

Upload a searchable PDF, DOCX, TXT or Markdown syllabus up to 2 MiB in browser mode or 15 MiB via Firebase jobs. See [the three-stage plan and setup](ACADEMIC_BRAIN_ARCHITECTURE.md). Use headings such as Unit I: Foundations or Chapter 2: Materials followed by topics separated by lines, commas or semicolons. The browser parser recognizes separate lines such as 6 periods and Learning outcomes: Explain the process. It does not OCR images. Save unit edits and review titles, topics and periods before approval. New titles must be unique in the course. Approval adds units to the live curriculum and map. The map links by unit, topic and source ID. Use Academic Search for keyword and vector retrieval.

Run npm run workflow after building to test Nursery and postgraduate setup, uploads, review, indexing and reload in Chrome. Screenshots are written to screenshots/.

## Hosting

Import the project root into Vercel as Vite with npm run build and dist. All scheduling, scoring, selection and exports run locally. Only /api/draft uses a Vercel function. Firebase Functions processes signed-in source uploads after separate deployment. No API keys are needed for manual workflows.

See [Firebase setup and workspace access](FIREBASE_SETUP.md). The supplied web configuration is bundled. Browser data and Firebase workspaces are separate. Firebase Analytics is opt-in.

For optional AI add server-only OPENAI_API_KEY and AI_ALLOWED_UIDS (comma-separated Firebase UIDs) to Vercel. AI_MODEL optionally overrides gpt-4.1-mini. Never prefix these secrets with VITE_. Use Vercel dev for local function testing. Selected course information, instructions and optional PDF are sent to OpenAI. Use only authorized materials. Configure provider spending limits before enabling users.

## Engine contracts

- curriculum.js validates drafts and computes coverage, overdue chapters, monthly targets and estimates. Weekly periods are optional. Forecast assumes equal effort per topic and constant weekly capacity without holidays. Recording a lesson increases actual periods once. Topic completion remains teacher-confirmed.
- paper.js uses approved, normalized unique questions. One row per chapter and difficulty specifies integer marks per set. Search groups equivalent marks and solves up to four sets together, bounded at 200000 search calls per cell. Internal choices use equal marks in the same cell. Repetition is a fallback only. Matching marks and difficulty does not guarantee identical question counts.
- Worksheet selection maximizes practice time without exceeding the budget. Explicit question minutes override estimated minutes per mark (1 easy, 1.5 medium, 2 hard, rounded up).
- api/draft.js checks Firebase identity and UID access, then validates provider output. Generated items require teacher review.
- Bulk import uses one line per question with pipe-separated question, solution, marks and difficulty. Word downloads are editable. Use browser print for PDF.

Pending production work includes shared institutions and permissions, billing, ERP/SSO, COE, calendar-aware planning and confidential release controls.

## Phase 2B

Open Academic Search with Ctrl+K or Cmd+K. See [search and enrichment setup](SEMANTIC_SEARCH.md) for model requirements, source review and current limits.

## Knowledge Graph and Assistant

See [the graph workflow](KNOWLEDGE_GRAPH.md) and [Phase 2 verification](PHASE_2_TESTING.md).

## Phase 3 pilot

Open Question Bank for Explorer, Moderation, Coverage, Collections, Previous papers, Content Studio and History. Start with the [local demo and benchmark](PHASE_3_TESTING.md), [architecture](QUESTION_BANK_ARCHITECTURE.md), [migration](QUESTION_DATA_MODEL.md), [AI setup](AI_PROMPT_MANAGEMENT.md), [security](PHASE_3_SECURITY.md), [paper contract](QUESTION_PAPER_STUDIO_API.md) and [remaining work](PHASE_3_CHANGELOG.md).
