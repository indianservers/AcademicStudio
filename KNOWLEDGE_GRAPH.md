# Academic Brain · Stage 2C

Open Knowledge Graph in the sidebar. Choose a target topic from the current workspace. The curriculum tree groups topics by unit. Use the mode menu to examine the concept network, prerequisites, sources, learning outcomes or gaps. Click topic nodes to refocus. The graph shows at most 15 curriculum topics or 18 links around the selection. Search can refocus a topic outside this neighborhood. These are rendering limits. The client still loads the workspace.

## Reviewing a connection

1. Select Relationships. Pick two topics or start with a candidate. Shared units, matching titles and explicit prerequisite text create suggestions. Find semantic links uses the same local embedding model as Academic Search over up to 500 other topics.
2. Check direction. If B requires A, set From to B and To to A. If A precedes B, set From to A and To to B.
3. Provide evidence and submit. Review the pending link and edit, reverse, reject or approve it. Approval requires a rationale. Equivalence requires sources for both topics. No candidate is automatically approved.
4. Open Learning path. Only approved REQUIRES and PRECEDES links order the sequence. RELATED_TO neighbors are optional. A prerequisite cycle blocks approval. Unmapped or removed prerequisites produce warnings. Retiring a link preserves its history.

## Knowledge review

Review shows the selected course's missing and pending units and the selected topic's two latest revisions. Open Knowledge Studio for full history and approval. Source approval and topic verification are separate. An approved unit with missing or changed source versions requires reassessment. The headline counts distinguish topics with an approved unit from topics with a source or a pending draft. Compare finds normalized title matches and flags unequal approved definitions for classification. It does not infer that different definitions are contradictory. There is no automatic destructive merge.

## Assistant

Source-grounded mode runs locally. It retrieves selected-topic data from the existing course-scoped index, shows verbatim approved excerpts, and links to their chunk positions. It also recognizes path and readiness questions. The last five exchanges are shown for the selected topic during this session. This is extractive retrieval. Previous turns are not sent to the model.

Other modes offer optional OpenAI synthesis after confirmation with Firebase identity and an allowed UID. The server validates citation numbers. This cannot establish factual entailment. Review the underlying passages before saving an AI response as a draft. Only the latest cited synthesis can be saved. Provider failures leave local evidence available. See SEMANTIC_SEARCH.md for setup.

## Data and deployment

Existing snapshots require no batch migration. Each course gains a graphKey on first use, persisted with the next save. Node identifiers combine that key, unit title and topic title. Renaming topics can leave links unresolved. Relationships and classifications persist as workspace-level relationships and conflicts arrays with owner scope and revision metadata. Derived nodes are reconstructed from the curriculum. There are no new Firestore indexes. Do not treat title-based links or snapshot audit history as an immutable record.

The current Firebase security boundary is a workspace, not each institution inside it. Use separate workspaces for separate customers. Owners and editors share review powers. The UI does not enforce independent dual approval. The admin configuration, deployment requirements and snapshot limits in FIREBASE_SETUP.md still apply. Before large production deployments, move graph and history into separately authorized collections, add stable migration-safe topic IDs and enforce review transitions server-side.

Further work includes role-specific review stages, merge and rollback tools, automatic formula conflict analysis, global or private knowledge layers, persistent vector indexes and provider budget enforcement.
