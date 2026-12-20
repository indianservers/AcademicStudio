import { test } from "node:test";
import assert from "node:assert/strict";
import { collect, keywordIndex, fuse, propose, saveVersion } from "./search.js";
const source = {
  id: "a",
  owner: "owner",
  version: 1,
  status: "completed",
  approved: true,
  name: "Physics",
  scope: "Class 9",
  hash: "file",
  linkedTopics: ["Dynamics / Force"],
};
const chapter = {
  name: "Dynamics",
  topics: "Force,Mass",
  outcome: "Calculate force",
  source: "a",
};
const course = () => ({
  subject: "Physics",
  grade: "9",
  chapters: [chapter],
  lessons: [],
  sources: [{ ...source }],
});
const chunk = {
  owner: "owner",
  version: 1,
  sourceId: "a",
  scope: "Class 9",
  id: "1",
  hash: "h1",
  pageStart: 2,
  section: "Dynamics",
  topics: ["Force"],
  kind: "definition",
  text: "Definition: A push or pull.",
};
const cloud = {
  owner: "owner",
  user: { uid: "owner" },
  role: "Owner",
  results: async () => [
    chunk,
    {
      ...chunk,
      id: "2",
      hash: "h2",
      kind: "paragraph",
      text: "Force, Mass",
      topics: [],
    },
  ],
};
test("collect scopes evidence by workspace, course, version and approval", async () => {
  const c = course(),
    calls = [];
  c.sources.push(
    { ...source, id: "b", approved: false },
    { ...source, id: "c", owner: "elsewhere" },
  );
  const { rows } = await collect(
    [c, course()],
    {
      ...cloud,
      results: async (id) => {
        calls.push(id);
        return [
          chunk,
          { ...chunk, owner: "elsewhere" },
          { ...chunk, scope: "admin" },
          { ...chunk, version: 2 },
        ];
      },
    },
    0,
  );
  assert.deepEqual(calls, ["a"]);
  assert.equal(rows.filter((d) => d.chunk).length, 1);
  await assert.rejects(collect([c], { ...cloud, role: null }));
  await assert.rejects(
    collect([c], {
      ...cloud,
      results: async () => {
        throw Object.assign(Error("Denied"), { code: "permission-denied" });
      },
    }),
  );
});
test("source extraction attaches citations, skips mere topic lists and reports missing material", async () => {
  const c = course(),
    { rows } = await collect([c], cloud);
  const draft = propose(rows, { data: c, index: 0 }, "Dynamics", "Force");
  assert.equal(draft.definition, chunk.text);
  assert.equal(draft.explanation, "");
  assert.equal(draft.references[0].page, 2);
  assert.equal(
    propose(rows, { data: c, index: 0 }, "Dynamics", "Mass").references.length,
    0,
  );
});
test("review preserves approved revision until replacement and respects source revocation", async () => {
  const c = course(),
    { rows } = await collect([c], cloud);
  const draft = propose(rows, { data: c, index: 0 }, "Dynamics", "Force");
  assert.throws(() =>
    saveVersion(c, draft, { ...cloud, role: "Viewer" }, "Manual"),
  );
  const v1 = saveVersion(c, draft, cloud, "Source extract");
  assert.equal((await collect([c], cloud)).rows.filter((d) => d.kid).length, 0);
  const v2 = saveVersion(c, v1, cloud, "Source extract", true);
  const v3 = saveVersion(
    c,
    { ...v2, example: "Kick a ball." },
    cloud,
    "Manual",
  );
  assert.equal((await collect([c], cloud)).rows.find((d) => d.kid).kid, v2.id);
  assert.throws(() => saveVersion(c, v1, cloud, "Manual", true));
  const v4 = saveVersion(c, v3, cloud, "Manual", true);
  assert.equal(v4.version, 4);
  assert.equal(v2.approved, false);
  assert.equal((await collect([c], cloud)).rows.find((d) => d.kid).kid, v4.id);
  c.sources[0].approved = false;
  assert.equal((await collect([c], cloud)).rows.filter((d) => d.kid).length, 0);
});
test("keyword ranking matches equations and rank fusion rewards agreement", () => {
  const docs = ["F = ma", "Vector field", "Momentum"].map((title) => ({
    title,
    text: "",
    context: "Class 9",
  }));
  assert.equal(keywordIndex(docs)("F = ma")[0].d, docs[0]);
  const [a, b, c] = docs.map((d) => ({ d }));
  assert.deepEqual(
    fuse([
      [a, b],
      [c, b],
    ]),
    [b.d, a.d, c.d],
  );
  assert.equal(fuse([[a, { d: { ...a.d } }]]).length, 1);
});
