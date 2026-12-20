import test from "node:test";
import assert from "node:assert/strict";
import {
  blank,
  make,
  index,
  descendants,
  remove,
  subset,
  paste,
  history,
  arrange,
  intelligence,
  fromBrain,
  uid,
} from "./graph.js";
import { layouts, validateAI, graphSchema } from "../functions/map-schema.js";
function sample() {
  const g = blank("Environment");
  g.nodes.push(
    make("Light", g.nodes[0].id, { source: "Doc · p. 3" }),
    make("Water", g.nodes[0].id),
  );
  g.nodes.push(make("Intensity", g.nodes[1].id));
  g.edges.push({
    id: uid(),
    from: g.nodes[1].id,
    to: g.nodes[3].id,
    relation: "related",
  });
  return g;
}
test("subtrees duplicate with independent relationships and delete atomically", () => {
  const g = sample(),
    ids = [g.nodes[1].id],
    copy = paste(g, subset(g, ids), g.nodes[0].id);
  assert.equal(copy.length, 2);
  assert.equal(g.edges[1].to, copy[1].id);
  assert.equal(copy[1].parent, copy[0].id);
  remove(g, ids);
  assert.equal(g.nodes.length, 4);
  assert.equal(g.edges.length, 1);
  assert.throws(() => remove(g, [g.nodes[0].id]));
  assert.ok(graphSchema.safeParse(g).success);
});
test("hierarchy rejects cycles, dangling edges, unsafe properties and duplicate ids", () => {
  for (const mutate of [
    (g) => (g.nodes[1].parent = g.nodes[3].id),
    (g) => (g.edges[0].to = "missing"),
    (g) => (g.nodes[0].color = "url(x)"),
    (g) => (g.nodes[0].html = "<b>"),
    (g) => (g.nodes[2].id = g.nodes[1].id),
  ]) {
    const g = sample();
    mutate(g);
    assert.equal(graphSchema.safeParse(g).success, false);
  }
});
test("all layouts preserve graph and restore custom positions", () => {
  const g = sample();
  g.nodes[1].x = 123;
  for (const layout of layouts.slice(1)) {
    arrange(g, layout);
    assert.ok(graphSchema.safeParse(g).success);
    assert.equal(g.edges.length, 1);
  }
  arrange(g, "Radial");
  assert.equal(g.nodes[1].x, 123);
});
test("undo redo and references round trip", () => {
  const g = sample(),
    h = history();
  h.record(g);
  g.nodes[0].title = "Edited";
  const earlier = h.step(g);
  assert.equal(earlier.nodes[0].title, "Environment");
  assert.equal(earlier.nodes[1].source, "Doc · p. 3");
  assert.deepEqual(
    graphSchema.parse(JSON.parse(JSON.stringify(h.step(earlier, true)))),
    g,
  );
});
test("coverage uses course concepts, not graph size", () => {
  const g = sample(),
    topics = ["Light", "Water", "Soil", "Heat"].map((title, i) => ({
      id: String(i),
      title,
    }));
  assert.equal(intelligence(g, topics).coverage, 50);
  assert.equal(intelligence(g, []).coverage, null);
  g.nodes[1].collapsed = true;
  assert.equal(descendants(g, [g.nodes[0].id], true).size, 3);
});
test("AI validates citation bounds, parent order and branch limits", () => {
  const node = {
    title: "Motion",
    type: "Topic",
    parent: -1,
    citation: 0,
    description: "Test",
    illustration: "",
  };
  const data = { nodes: [node, { ...node, parent: 0 }], edges: [] };
  assert.equal(validateAI(data, 1).nodes.length, 2);
  assert.throws(() => validateAI(data, 0));
  assert.throws(() => validateAI(data, 1, 1, 0));
  data.nodes[1].parent = 1;
  assert.throws(() => validateAI(data, 1));
});
test("Academic Brain conversion preserves approved relationships and concept links", () => {
  const course = { subject: "Synthetic", chapters: [{ name: "Motion" }] };
  const nodes = ["Speed", "Time"].map((title, i) => ({
    id: String(i),
    title,
    chapter: "Motion",
    xi: 0,
    ti: i,
    verified: { definition: "Verified", references: [] },
  }));
  const brain = {
    byCourse: [nodes],
    edges: [{ from: "0", to: "1", type: "REQUIRES" }],
  };
  const g = fromBrain(brain, 0, course);
  assert.equal(index(g).by.get(g.edges[0].from).concept, "0");
  assert.equal(g.edges[0].relation, "prerequisite");
  assert.equal(fromBrain(brain, 0, course, course.chapters[0]).nodes.length, 3);
  assert.equal(fromBrain(brain, 0, course, null, nodes[0]).nodes.length, 1);
});
