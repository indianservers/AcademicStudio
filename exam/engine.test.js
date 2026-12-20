import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./demo.js";
import { assemble, validate, replace, compare, duration } from "./engine.js";
test("deterministic four-set assembly, choice accounting, locked partial regeneration", () => {
  const { c, e } = fixture();
  e.sets = assemble(c, e);
  assert.deepEqual(assemble(c, e), e.sets);
  assert.equal(duration(e, e.sets[0]), 24);
  assert.equal(compare(e).length, 6);
  assert.ok(compare(e).every((p) => !p.common));
  e.sets[0][0].locked = true;
  const next = assemble(c, e, 0);
  assert.deepEqual(next[0][0], e.sets[0][0]);
  assert.notEqual(next[0][1].id, e.sets[0][1].id);
  assert.deepEqual(next.slice(1), e.sets.slice(1));
  assert.throws(() => replace(c, e, 0, 0, c.questions[2]));
  assert.throws(() => replace(c, e, 0, 1, e.sets[1][0]));
  const spare = c.questions.find(
    (q) => q.marks === 2 && !e.sets.flat().some((t) => t.id === q.id),
  );
  e.sets = replace(c, e, 0, 1, spare);
  assert.deepEqual(validate(c, e), []);
  spare.approved = false;
  assert.ok(validate(c, e).length);
});
test("shortages, time, overlap and stale keys block inappropriate allocation", () => {
  const { c, e } = fixture(4);
  assert.throws(() => assemble(c, e), /need/);
  e.config.overlap = 100;
  e.sets = assemble(c, e);
  assert.ok(compare(e).every((p) => p.common > 0));
  e.config.duration = 23;
  assert.ok(validate(c, e).length);
  e.config.duration = 30;
  e.sets[0][0].answer = "wrong";
  assert.ok(validate(c, e).length);
});
test("topic, source, reference version and marking scheme constraints are enforced", () => {
  const { c, e } = fixture();
  e.rows[0].topic = "Missing";
  assert.throws(() => assemble(c, e), /found 0/);
  e.rows[0].topic = "Products";
  e.config.grounded = true;
  assert.throws(() => assemble(c, e), /found 0/);
  c.sources = [{ id: "s", version: 1, approved: true, owner: "local" }];
  for (const q of c.questions) q.references = [{ sourceId: "s", version: 1 }];
  e.sets = assemble(c, e);
  e.sets[0][0].rubric = [{ points: 1, label: "Partial" }];
  assert.match(validate(c, e).join(" "), /Marking steps/);
  delete e.sets[0][0].rubric;
  c.sources[0].version++;
  assert.match(validate(c, e).join(" "), /changed/);
});
test("duplicate labels, variation reuse and combined stock shortages fail closed", () => {
  const { c, e } = fixture();
  e.rows[1].section = "A";
  assert.throws(() => assemble(c, e), /unique/);
  e.rows[1].section = "B";
  for (const q of c.questions) q.variationFamily = "shared";
  assert.throws(() => assemble(c, e), /No complete/);
});
