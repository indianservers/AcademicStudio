import test from "node:test";
import assert from "node:assert/strict";
import { create, available } from "./service.js";
import { verify, transition, solve } from "./verify.js";
const course = () => ({
  chapters: [{ name: "Algebra", topics: "Linear" }],
  questions: [],
});
const base = {
  chapter: "Algebra",
  topic: "Linear",
  text: "Solve 2x + 5 = 17.",
  type: "Numerical",
  level: "Easy",
  bloom: "Apply",
  language: "English",
  minutes: 2,
  marks: 1,
  answer: "6",
};
test("exact verification handles equations, invalid operations, fractions and units without evaluating code", () => {
  for (const [t, a] of [
    ["Calculate 2/3", "2/3"],
    ["Convert 2 km to m", "2000"],
    ["Solve 2x + 5 = 17.", "6"],
    ["Mean of 1,2,3", "2"],
    ["Simple interest on 1000 at 8% for 2 years", "160"],
    ["12% of 50", "6"],
  ])
    assert.equal(solve(t).result, a);
  assert.throws(() => solve("1/0"));
  assert.throws(() => solve("0x + 1 = 1"));
  assert.equal(solve("process.exit()"), undefined);
  assert.ok(
    verify(course(), { ...base, text: "Convert 2 km to m", answer: "2000 cm" })
      .blocked,
  );
});
test("MCQ, accounting, programming and duplicates are handled explicitly", () => {
  const c = course();
  const q = create(c, { ...base, type: "MCQ", options: ["6", "6"] }, {});
  assert.ok(verify(c, q).blocked);
  q.options = ["6", "7"];
  assert.ok(!verify(c, q).blocked);
  assert.ok(
    verify(c, {
      ...base,
      type: "Accounting",
      text: "Enter a sale",
      ledger: "100,10",
    }).blocked,
  );
  assert.ok(
    verify(c, {
      ...base,
      type: "Programming",
      text: "Write a loop",
    }).checks.some(
      (x) => x.status === "Not verified" && x.detail.includes("sandbox"),
    ),
  );
  assert.ok(verify(c, create(c, base, {})).blocked);
});
test("no bypass of validation; old publication retained until replacement; viewer denied", () => {
  const c = course(),
    q = create(c, base, {});
  const publish = (v) => {
    for (const st of ["Validated", "In review", "Approved", "Published"])
      transition(c, v, st, {}, "Reviewed");
  };
  assert.throws(() => transition(c, q, "Published", {}));
  assert.throws(() => transition(c, q, "Validated", { role: "Viewer" }));
  publish(q);
  const incorrect = create(c, { ...base, answer: "7" }, {}, q);
  transition(c, incorrect, "Validated", {});
  assert.equal(incorrect.status, "Failed");
  assert.deepEqual(available(c), [q]);
  const fixed = create(c, base, {}, incorrect);
  publish(fixed);
  assert.deepEqual(available(c), [fixed]);
});
