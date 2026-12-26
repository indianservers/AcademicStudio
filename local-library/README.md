# Academic Studio local review library

Open [the review queue](http://127.0.0.1:4478/mysql-library/) on this PC. Search by curriculum, subject, chapter or topic. Each result shows its full curriculum path. The source URL is a curriculum reference, not confirmation that the answer was independently reviewed.

Reviewers can edit the text, flag a correction, save a draft or approve that placement. Verify the subject match, grade, language, reasoning and answer before approval. In an exit assessment keep the separate Teacher guide line above the answers. Approval applies only to the selected location. Reopen the material in [the local teacher workspace](http://127.0.0.1:4478/) to load the decision. Use Teaching Packs for exit assessments. No Firebase import or publication is required.

The local service assumes a trusted, single-user computer. Anyone on the computer who can open the queue can review material. Keep it on loopback. The separate MySQL 8 instance listens on 127.0.0.1 port 33461. Its data and connection settings stay under the current Windows user's LocalAppData folder in AcademicStudio\library-mysql. Do not share this directory. The existing MySQL80 service is separate.

## Restart after a reboot

From the project root in PowerShell run

    .\local-library\start.ps1
    npm.cmd run library:local

To rebuild the index after curriculum or source changes, run `npm.cmd run library:seed` with the dedicated MySQL instance running. Initial setup on a new computer needs this step before the server starts. The importer preserves edited and approved rows and refreshes untouched pending source material. It keeps old locations out of the active catalogue using snapshots. Run `node local-library/verify.mjs` against a newly seeded, unreviewed library to check coverage and the teacher preview using a simulated approval.

## Content and coverage

The importer reads original questions, activities and cases in this folder, available Class 7–10 exercises under catalog, and subject notes from curriculum-notes.js. It does not call a model or the generic pack builder. Repeated resource bodies share a materials record. Attachments store the resource type, location, local edits, revision and decision. Course scope keys follow the application’s scopeFor format. Starter-course paths are indexed separately.

The coverage.csv report records one row per directory entry. A location counts as covered when it has at least one stored resource. It may still lack other formats or approval. Suggested topics are tagged separately and subject cases do not count as chapter coverage. The starter workspace is separate from the directory totals. Unmatched locations remain empty.

Use complete-packs.csv for direct links to each location with all 19 resource types. Each link opens the exact chapter or topic. The resource and status filters stay within that selection until you run a new search. The numbers in the individual resource columns of coverage.csv count locations, regardless of approval.

The authored folder contains original lessons. Each line has a publication resource ID followed by a vertical bar and the complete text. A pilcrow separates paragraphs or slides, a tilde separates lines and a section sign separates an assessment from its answer key. The importer checks all 19 IDs and the quiz question and answer counts. It reuses a pack only at mapped locations, retaining existing worked examples and assessments where available. A matching topic can appear across several boards or programmes. Review suitability for each placement before approving it.

## Restoring the MySQL snapshot

The four numbered academic-studio-*.sql.gz files form one ordered MySQL 8 dump of the five library tables, including historical catalogue snapshots and review states. Use a fresh, empty database. Load the parts together in a single connection so session settings apply throughout. From this directory in Bash, with a configured MySQL login and an empty academic_studio database, run

```sh
gzip -dc academic-studio-0[1-4].sql.gz | mysql --default-character-set=utf8mb4 academic_studio
```

The SHA-256 of the concatenated decompressed SQL is `2da6fb8aeb691d6c9fea06a213b2689a38530db40eea25c50cb4c0d3c5d5fa12`. The dump excludes server users and passwords.

## Chapter plans and teaching guides

Open **Chapter Library.html** in Chrome or Edge for a searchable, printable snapshot. Reading works offline. The review link requires the local service. Filter by programme and example availability. A worked response is an illustrative exercise, not an answer key for the whole chapter.

The chapter writer runs during `npm.cmd run library:seed`. It applies only to mapped chapters and starter chapters. Topic-level resources keep the existing pack rules. Teacher edits and review decisions take precedence. After restoring the older numbered SQL snapshot, rerun the seed to add the chapter drafts. Use `node local-library/export-chapters.mjs` to validate and rebuild the reader after seeding. The export includes local drafts and edits. Keep it private.

The writer combines curriculum headings and concept lists with subject-specific instructional routines, short board problems and selected local examples. Teaching methods, sentence patterns and problem structures recur. The checks reject identical document bodies after removing the course heading and reject repeated worked questions. They cannot certify pedagogical originality, factual accuracy or fit to the prescribed textbook. Review topic alignment and age suitability locally before approval.

Use **chapter-index.csv** for chapter links and **missing-chapters.csv** for courses that need outlines. A suggested topic or subject name does not establish a chapter boundary. The directory coverage report excludes the five starter chapters.
