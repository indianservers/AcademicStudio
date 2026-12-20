# Document intelligence · source chunking

The Stage 1 module in `brain/chunk.js` accepts extracted pages. It does not fetch files, perform OCR, infer page numbers or send text to a model. Run `node --test brain/chunk.test.js` with Node 24.

```js
import {chunkPages} from './brain/chunk.js'
const chunks = await chunkPages(
  [{page: 1, text: 'Chapter 1: Motion\nTopic: Speed\nv = d / t'}],
  {sourceId: 'book', version: 1, owner: 'school', scope: 'physics', language: 'en'},
  {maxTokens: 320, overlap: 32}
)
```

Pages are ordered and numbered from 1. Use null when the source provides no page numbers. Each chunk stays on its source page. Page and section boundaries take precedence over overlap. A heading updates the section for subsequent blocks, including on later pages. Explicit Topic and Concept labels populate associations until the next heading. For bounded repeated metadata, section titles over 512 characters and label lists over 1024 characters remain in the text without being copied into metadata.

The parser recognizes English educational headings, Markdown headings, decimal subsections, paragraphs, common instructional labels, formula symbols and tabular text using tabs or pipes. It trims line margins and normalizes line endings. Store original pages separately for exact source inspection. Recognition is heuristic. Spacing, multi-column layout and unlabeled equations can affect it. Every chunk starts pending review.

The default target is 320 lexical tokens. A token is a Unicode word or a single non-whitespace symbol. These counts are not provider billing counts. Long blocks prefer sentence or row breaks with up to 32 repeated lexical tokens by default. Short independent blocks stay separate. Set overlap to zero for no repetition. Embedding model version stays null until a later stage supplies real embeddings.

IDs are SHA-256 digests over owner, scope, source, version, occurrence and content hash. Replaying identical input with identical options yields stable IDs. Use a new source version after edits and upsert by ID on retries. Repeated passages retain separate citations. Their content hashes support reuse within a tenant, never authorization or cross-tenant lookup. The caller is responsible for access enforcement, storage and duplicate-file rejection.
