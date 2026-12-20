import { buildGraph, readiness, pathFor } from "./graph.js";
import { keywordIndex, collect } from "./search.js";
import assert from "node:assert/strict";
const courses = Array.from({ length: 16 }, (_, ci) => ({
  graphKey: "course" + ci,
  grade: String(1 + (ci % 12)),
  board: ci % 2 ? "CBSE" : "State board",
  institution: "Synthetic " + (ci % 4),
  subject: "Subject " + ci,
  lessons: [],
  sources: [{ id: "doc" + ci, name: "Sample " + ci, approved: true }],
  chapters: Array.from({ length: 10 }, (_, xi) => ({
    name: "Unit " + xi,
    source: "doc" + ci,
    topics: Array.from(
      { length: 10 },
      (_, ti) => "Topic " + xi + "-" + ti,
    ).join(","),
    outcome: "Explain the material in unit " + xi,
  })),
}));
const db = { courses },
  cloud = {};
const data = buildGraph(db, cloud);
db.relationships = data.nodes.flatMap((n, i) =>
  n.ti
    ? [
        {
          owner: "local",
          id: "r" + i,
          type: "REQUIRES",
          status: "approved",
          from: n.id,
          to: data.nodes[i - 1].id,
        },
      ]
    : [],
);
const results = [];
for (let i = 0; i < 11; i++) {
  const start = performance.now(),
    g = buildGraph(db, cloud);
  assert.equal(readiness(g.nodes).topics, 1600);
  const graph = performance.now();
  assert.equal(pathFor(g, g.nodes.at(-1).id).order.length, 10);
  const path = performance.now();
  const { rows } = await collect(courses, cloud);
  const search = keywordIndex(rows);
  const ready = performance.now();
  assert.ok(search("Topic 9-9").length);
  const stop = performance.now();
  results.push([graph - start, path - graph, ready - path, stop - ready]);
}
console.log(
  "Synthetic fixture: 4 institutions, 16 course outlines, 1600 topics, 1440 links. Median ms for graph, path, build index, query",
  results[0].map((_, i) =>
    results
      .map((r) => r[i])
      .sort((a, b) => a - b)[5]
      .toFixed(2),
  ),
);
