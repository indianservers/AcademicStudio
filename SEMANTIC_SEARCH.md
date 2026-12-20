# Academic Search and Knowledge Studio · 2B

Open Academic Search or press Ctrl+K / Cmd+K. Search a single course or all accessible courses, select a category and choose Keyword, Semantic or Hybrid. A blank query browses records. Saved and recent searches are scoped to the workspace and user in this browser. Clear history removes both lists. Do not store sensitive search terms on shared devices.

## Retrieval

The active workspace snapshot provides curriculum, approved lessons, source metadata and approved knowledge versions. Signed-in searches recheck Firestore access and the workspace revision. Evidence reads are restricted by the workspace rules. The client checks course selection, source approval, owner, scope, version and source ID before ranking. Institutions under one owner share the same access boundary. Legacy records lacking extracted text remain searchable by title. Exact source matches open the chunk inspector.

Keyword search builds a temporary inverted index with BM25-style term weighting and an exact phrase bonus. Semantic mode uses a Web Worker to embed the query and eligible text before cosine comparison. Hybrid mode uses reciprocal rank fusion with k = 60. Both lists have equal weight. The current cosine cutoff of 0.22 is an initial heuristic, not a confidence score. Identical chunks within one course and category collapse to a single hit. The UI displays 12 results at a time.

## Embedding setup

Keyword search requires no credentials. Semantic and hybrid search use the pinned Xenova/all-MiniLM-L6-v2 q8 model by default. First use downloads approximately 23 MB of model weights from Hugging Face plus the WebAssembly runtime served with the app. Queries and course text stay in the browser for these modes. The browser can cache model assets. The current in-memory vector cache includes workspace, model ID, revision, dimension and input text. Reloading clears vectors. Choose Keyword if model access is unavailable.

To change models, set VITE_EMBEDDING_MODEL to a compatible Hugging Face organization/model ID, VITE_EMBEDDING_REVISION to its pinned 40-character commit and VITE_EMBEDDING_DIMENSIONS to the expected integer output size. Rebuild the frontend. The worker requires Transformers.js feature extraction with q8 weights, mean pooling and normalized output. Only the default 384-dimensional English model was tested. Model selection is an operator decision, not user input.

## Enrichment

Select Knowledge Studio, course, chapter and topic. Faculty can write a draft, extract relevant approved source material or request an AI-assisted draft. The extract mode copies up to three passages with citations. A topic list alone does not qualify as an explanation. Bulk review previews missing topics in the current chapter and saves supported drafts with zero model calls. It skips topics with existing versions. Approval is a separate action. Only the most recent approved revision appears in search while a replacement is pending.

AI assistance uses the existing server-only OPENAI_API_KEY, AI_ALLOWED_UIDS and optional AI_MODEL via /api/draft. The user must confirm sending the topic, course context and selected excerpts. No AI claim is automatically marked verified. A faculty approval is a workspace workflow action. Editors can modify the workspace snapshot, so the history is not a tamper-proof audit trail.

## Validation and limits

Run npm ci, npm test, npm run build, npm run smoke, npm run workflow and npm run semantic. The last two tests require Chrome. The semantic test requires model download access. A local Chrome run over four records took 16.24 s including the first model load and 74 ms for the next hybrid query. These timings are illustrative. The UI workflow exercises evidence navigation, approval, version search and responsive layout.

The current implementation reads all eligible course chunks when searching, with Firestore read costs on cloud workspaces. The semantic provider is limited to 500 filtered records per search and uses up to 1200 characters of each body. Larger deployments need a permission-scoped persistent index. Firestore vector configuration and live provider calls have not been validated. No vector index is required for the current client implementation. Knowledge versions live in course.knowledge under the existing workspace size limits. Research connectors, structured per-field attribution, cross-programme concept normalization, asynchronous bulk generation with budgets, and persistent server vector retrieval remain future work.
