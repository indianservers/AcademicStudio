# Academic Brain document jobs

## Setup

Run npm ci at the repository root and npm ci --prefix functions. Run npm --prefix functions test from the root. Tests import the shared brain/chunk.js and the root DOCX fixture generator. Use Node 22.13+ on the Node 22 runtime. Local tests ran on Node 24. Before packaging, copy brain/chunk.js to functions/brain/chunk.js. The deployable function imports this packaged copy at invocation time.

Configure Cloud Firestore, the default Firebase Storage bucket and their access rules. Provision billing and permissions for Firebase Functions v2, Eventarc, Firestore and Cloud Storage. The runtime service account needs to read source files and read/write the job tree. After reviewing the target project and deployment config, deploy the processStudioSource function. It uses the default region, 1 GiB, one concurrent job per instance, up to three instances, and a 540-second timeout. Select a supported region matching the database before deployment. No provider key is required for extraction.

## Job lifecycle

An authorized client archives the original under studios/{owner}/{sourceId}, then creates studios/{owner}/jobs/{sourceId} in Firestore with queued status. Store the original SHA-256 hex digest in hash, alongside filename, owner, sourceId, version, scope, language, createdAt and createdBy. The worker rechecks creator membership, claims only the current queue revision, and logs progress in the job. Use immutable source IDs for new uploads.

The worker verifies bytes and extracts page text using PDF.js or Mammoth. Plain Markdown and TXT must be UTF-8. DOCX and plain text have null page numbers. An image-only source requires OCR elsewhere. Review emptyPages on mixed PDFs. The worker writes pages and chunks as sibling subcollections under the job using six-digit ordinal doc IDs. Publication and completed status are atomic. Read results only when completed. All generated chunks require verification.

Set status to cancelled to stop publication. Work already in memory can continue until the next checkpoint. Requeue a failed or cancelled job by changing only status to queued. Storage reads retry after one and two seconds. Trigger delivery retries recover interrupted jobs after a 560-second lease, restarting from the source. Attempts are limited to six per source. The last 20 log entries, progress and error remain in the job. No partial PDF checkpoint or automatic OCR is provided.

Limits are 15 MiB input, 48 MiB declared DOCX expansion, 3,000 archive entries, 150,000 extracted characters, 200 pages and 240 chunks. Larger documents must be split. Test the deployed service with non-sensitive fixtures before uploading institutional content. Local tests exercise real PDF and DOCX extraction and the shared chunker, with simulated Firestore transactions and Storage reads. They do not exercise live billing, Eventarc delivery or production permissions.
