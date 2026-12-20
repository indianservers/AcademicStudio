import test from "node:test";
import assert from "node:assert/strict";
import { pattern, start, check, marks, sum } from "./blueprint.js";
import { partition, hydrate, migrate } from "../bank/model.js";
test("patterns distinguish assessed marks from offered alternatives", () => {
  const c = { chapters: [{ name: "Geometry" }], questions: [] };
  for (const [name, total] of Object.entries({
    Primary: 25,
    Secondary: 80,
    Engineering: 60,
    Degree: 50,
    "Higher secondary": 60,
  }))
    assert.equal(sum(pattern(name, c), marks), total);
  const e = start(c, { name: "School", year: "2026" }, {});
  e.config.subject = "Maths";
  assert.deepEqual(check(e), []);
  Object.assign(e.rows[0], { count: 2, take: 1, or: true });
  assert.ok(check(e).length);
});
test("old manifests load and new papers remain staff-only", () => {
  const db = migrate({ courses: [{ questions: [], sheets: [], papers: [] }] });
  const old = partition(JSON.stringify(db));
  for (const [key, v] of old.staff) {
    const m = JSON.parse(v);
    delete m.exams;
    old.staff.set(key, JSON.stringify(m));
  }
  assert.deepEqual(JSON.parse(hydrate(old.body, old.staff)), db);
  db.courses[0].exams = [{ id: "e", answer: "privateKeyExample" }];
  const { body, staff } = partition(JSON.stringify(db));
  assert.ok(!body.includes("privateKeyExample"));
  assert.deepEqual(JSON.parse(hydrate(body, staff)), db);
});
