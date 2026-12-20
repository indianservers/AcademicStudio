import { test } from "node:test";
import assert from "node:assert/strict";
import { paperCandidates } from "./catalog.js";
import { partition, migrate, hydrate } from "./model.js";
test("version pins cannot silently pick a replacement or stale source", () => {
  const q = {
    chapter: "A",
    topic: "B",
    answer: "hidden",
    approved: true,
    owner: "x",
    references: [{ sourceId: "s", version: 1 }],
  };
  const db = migrate({
    courses: [
      {
        chapters: [{ name: "A", topics: "B" }],
        questions: [q],
        papers: [],
        sheets: [],
        sources: [{ id: "s", version: 1, owner: "x", approved: true }],
      },
    ],
  });
  const c = db.courses[0];
  c.collections = [{ id: "list", ids: [q.id] }];
  const params = { collectionId: "list", grounded: true };
  assert.equal(paperCandidates(c, params).total, 1);
  assert.ok(!JSON.stringify(paperCandidates(c, params)).includes("hidden"));
  assert.throws(() => paperCandidates(c, params, { role: "Viewer" }));
  c.sources[0].version++;
  assert.equal(paperCandidates(c).total, 0);
  assert.throws(() => paperCandidates(c, params));
  const before = partition(JSON.stringify(db));
  c.questions.unshift({ ...q, id: "new" });
  const after = partition(JSON.stringify(db));
  assert.equal(
    [...after.staff].filter(([k, v]) => before.staff.get(k) !== v).length,
    2,
  );
  assert.deepEqual(JSON.parse(hydrate(after.body, after.staff)), db);
});
