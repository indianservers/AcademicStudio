# Paper Studio implementation plan

Baseline 1183573 has a chapter and level allocator, a legacy preview, editable Word export, staff document partitioning and an approved-bank service. The browser loads a full authorized workspace. There is no central exam authority, rendering server or durable export queue. Keep legacy routes and their tests. Use the existing course and owner boundary.

1. Extend staff manifests with backward-compatible exam records. Test old snapshots and viewer separation.
2. Define typed-by-construction matrix rows with section, chapter, difficulty, format, marks, attempted and offered counts. Check choice arithmetic.
3. Allocate current publications with bounded deterministic search. Diagnose shortages and return no partial draft on failure.
4. Keep question versions pinned. Constrain replacements, preserve locks, edit instructions and revalidate.
5. Compare every pair of sets for reuse and duration. Test insufficient inventory.
6. Project separate student, key, marking and model documents. Check stale or changed sources.
7. Use native print layout and Word paragraphs. Inspect rendered files and compare extracted content.
8. Add history, corrections, role gates, approval fingerprint, timed release and withdrawal. Test server rules independently.
9. Summarize usage and provide a metadata handoff. Measure the limits of interactive processing.
10. Exercise local persistence, exports and restricted access. Report unsupported infrastructure explicitly.
