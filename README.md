# Academic Studio

Use Node 24. Run npm ci, npm test, npm run build and npm run smoke (requires Chrome). Run npm run dev for local browser storage. Demo data is created on first use. Settings → Start fresh clears the active workspace and retains one course to edit. Export JSON before resetting. Only restore trusted Studio backups.

## Hosting

Import the project root into Vercel as Vite with npm run build and dist. All scheduling, scoring, selection and exports run locally. Only /api/draft uses a Vercel function. No API keys are needed for manual workflows.

For cloud storage, enable Google sign-in, authorize the deployment hostname, create Firestore and deploy firestore.rules (merge with existing rules if applicable). Set the four client values in .env.example and redeploy. Each Firebase UID has its own studios document. Browser and cloud data are separate. Older starter notes are not migrated. This prototype uses whole-workspace saves, last writer wins, with a 750000 character rule and Firestore document size limits. Approvals are workflow states, not role enforcement. Do not use for confidential exams yet.

For optional AI add server-only OPENAI_API_KEY and AI_ALLOWED_UIDS (comma-separated Firebase UIDs) to Vercel. AI_MODEL optionally overrides gpt-4.1-mini. Never prefix these secrets with VITE_. Use Vercel dev for local function testing. Selected course information, instructions and optional PDF are sent to OpenAI. Use only authorized materials. Configure provider spending limits before enabling users.

## Engine contracts

- curriculum.js validates drafts and computes coverage, overdue chapters, monthly targets and estimates. Weekly periods are optional. Forecast assumes equal effort per topic and constant weekly capacity without holidays. Recording a lesson increases actual periods once. Topic completion remains teacher-confirmed.
- paper.js uses approved, normalized unique questions. One row per chapter and difficulty specifies integer marks per set. Search groups equivalent marks and solves up to four sets together, bounded at 200000 search calls per cell. Internal choices use equal marks in the same cell. Repetition is a fallback only. Matching marks and difficulty does not guarantee identical question counts.
- Worksheet selection maximizes practice time without exceeding the budget. Explicit question minutes override estimated minutes per mark (1 easy, 1.5 medium, 2 hard, rounded up).
- api/draft.js checks Firebase identity and UID access, then validates provider output. Generated items require teacher review.
- Bulk import uses one line per question with pipe-separated question, solution, marks and difficulty. Word downloads are editable. Use browser print for PDF.

Pending production work includes shared institutions and permissions, billing, ERP/SSO, COE, calendar-aware planning and confidential release controls.
