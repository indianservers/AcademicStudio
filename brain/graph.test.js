import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildGraph,
  recordEdge,
  pathFor,
  candidates,
  overlaps,
  readiness,
} from "./graph.js";
import { retrieve, validateSynthesis } from "./assistant.js";
const cloud = {
  owner: "tenant",
  user: { uid: "a" },
  role: "Editor",
  checkAccess: async () => {},
};
const course = () => ({
  grade: "11",
  subject: "Physics",
  chapters: [
    { name: "Mechanics", topics: "Motion, Speed, Force, Mass", source: "s" },
  ],
  sources: [
    { id: "s", name: "Source", owner: "tenant", approved: true, version: 1 },
  ],
  lessons: [],
});
const fixture = () => ({ courses: [course()] });
function link(db, a, b, type = "REQUIRES") {
  const { nodes } = buildGraph(db, cloud);
  const edge = recordEdge(db, cloud, {
    from: nodes[a].id,
    to: nodes[b].id,
    type,
    evidence: "Reviewed unit sequence",
  });
  return recordEdge(db, cloud, edge, "approved");
}
test("approved prerequisites order a diamond once and separate optional topics", () => {
  const db = fixture();
  link(db, 2, 1);
  link(db, 2, 3);
  link(db, 1, 0);
  link(db, 0, 3, "PRECEDES");
  const g = buildGraph(db, cloud);
  const titles = pathFor(g, g.nodes[2].id).order.map((n) => n.title);
  assert.equal(titles[0], "Motion");
  assert.deepEqual(titles.slice(1, 3).sort(), ["Mass", "Speed"]);
  assert.equal(titles[3], "Force");
  assert.equal(titles.length, 4);
  assert.throws(() => link(db, 0, 2), /Circular/);
  assert.equal(buildGraph(db, cloud).edges.length, 4);
  const more = fixture();
  link(more, 0, 1, "RELATED_TO");
  const g2 = buildGraph(more, cloud);
  assert.equal(pathFor(g2, g2.nodes[0].id).optional[0].title, "Speed");
});
test("suggestions require review and conflicting updates are rejected", () => {
  const db = fixture(),
    g = buildGraph(db, cloud);
  const p = recordEdge(db, cloud, candidates(g, g.nodes[0])[0]);
  assert.equal(buildGraph(db, cloud).edges.length, 0);
  assert.throws(() => recordEdge(db, cloud, p, "approved"), /rationale/);
  recordEdge(db, cloud, p, "rejected");
  assert.throws(() => recordEdge(db, cloud, p, "approved"), /out of date/);
});
test("workspace filtering, orphan handling and read-only guards", () => {
  const db = fixture();
  const e = link(db, 2, 1);
  const other = buildGraph(db, { ...cloud, owner: "foreign" });
  assert.equal(other.edges.length, 0);
  assert.equal(other.nodes[0].evidence.length, 0);
  assert.throws(() =>
    recordEdge(db, { ...cloud, role: "Viewer" }, e, "retired"),
  );
  assert.throws(() =>
    recordEdge(db, cloud, { from: e.from, to: "absent", type: "REQUIRES" }),
  );
  db.courses[0].chapters[0].topics = "Motion, Force";
  const g = buildGraph(db, cloud);
  assert.equal(g.missing.length, 1);
  assert.match(pathFor(g, e.from).warnings[0], /Missing/);
});
test("matching titles flag differing definitions, not automatic equivalence; reassessment is selective", () => {
  const db = { courses: [course(), course()] };
  db.courses.forEach((c, i) => {
    c.knowledge = [
      {
        owner: "tenant",
        id: String(i),
        topic: "Motion",
        chapter: "Mechanics",
        definition: "variant " + i,
        approved: true,
        references: [{ sourceId: "s", version: 1 }],
      },
    ];
  });
  const g = buildGraph(db, cloud),
    [pair] = overlaps(g, g.nodes[0]);
  assert.equal(pair.conflict, true);
  assert.equal(pair.equivalent, false);
  link(db, 0, 4, "EQUIVALENT_TO");
  db.courses[1].sources[0].version = 2;
  const next = readiness(buildGraph(db, cloud).nodes);
  assert.equal(next.verified, 1);
  assert.equal(next.stale, 1);
});
test("assistant excludes unauthorized passages, handles empty evidence and validates returned citations", async () => {
  const db = fixture(),
    g = buildGraph(db, cloud);
  const a = await retrieve(db, cloud, g, g.nodes[0], "Describe motion");
  assert.equal(a.passages.length, 0);
  assert.throws(() => validateSynthesis({ answer: "X", citations: [2] }, 1));
  assert.deepEqual(
    validateSynthesis({ answer: "X", citations: [1, 1] }, 1).citations,
    [1],
  );
  await assert.rejects(
    retrieve(
      db,
      {
        ...cloud,
        checkAccess: async () => {
          throw Error("Revoked");
        },
      },
      g,
      g.nodes[0],
      "Motion",
    ),
    /Revoked/,
  );
});
