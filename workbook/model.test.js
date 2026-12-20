import test from "node:test";
import assert from "node:assert/strict";
import {
  fresh,
  generateSections,
  problems,
  totals,
  importSheet,
  move,
} from "./model.js";
import { pages, word } from "./export.js";
import { partition, hydrate } from "../bank/model.js";
const question = (chapter, level, id) => ({
  chapter,
  level,
  id,
  text: "Exercise " + id,
  answer: "PRIVATE KEY " + id,
  rubric: "FACULTY ONLY",
  solution: "SECRET STEPS",
  type: "Short answer",
  topic: "Topic",
  marks: 2,
  minutes: level === "Easy" ? 2 : 4,
  approved: true,
  status: "Published",
});
const c = {
  bankId: "synthetic",
  subject: "Synthetic",
  grade: "10",
  chapters: ["A", "B"].map((name, i) => ({
    name,
    topics: "Topic",
    done: 1 - i,
  })),
  questions: [
    question("A", "Easy", "1"),
    question("A", "Hard", "2"),
    question("B", "Easy", "3"),
    { ...question("B", "Easy", "4"), status: "Draft", approved: false },
  ],
};
const build = (params = {}) => ({
  ...fresh(c, "Demo"),
  ...generateSections(c, {
    selected: ["A", "B"],
    time: 5,
    level: "All",
    ...params,
  }),
});
test("time and completion filters select published items", () => {
  const b = build();
  assert.deepEqual(
    b.sets.map((a) => a.map((q) => q.id)),
    [["2"], ["3"]],
  );
  assert.equal(totals(b).minutes, 6);
  assert.equal(build({ completed: true }).sections.length, 1);
  assert.equal(build({ level: "Easy" }).sets[0][0].id, "1");
  assert.ok(problems(build({ type: "MCQ" }), c).length);
  assert.throws(() => build({ selected: [] }));
});
test("worksheet merge skips duplicates and refuses unapproved material", () => {
  const b = build(),
    s = { approved: true, sets: [c.questions.slice(0, 3)] };
  assert.equal(importSheet(b, s, c), 1);
  assert.equal(importSheet(b, s, c), 0);
  assert.throws(() => importSheet(b, { ...s, approved: false }, c));
  assert.throws(() => importSheet(b, { ...s, sets: [[c.questions[3]]] }, c));
});
test("stale questions, duplicate exercises and invalid marks block approval", () => {
  const b = build();
  assert.deepEqual(problems(b, c), []);
  b.sets[0][0].answer = "changed";
  assert.ok(problems(b, c).length);
  b.sets[0].push(b.sets[0][0]);
  b.figureMarks = -1;
  assert.ok(problems(b, c).length >= 3);
});
test("student pages omit keys and stay aligned with teacher key and diagrams", async () => {
  const b = build();
  b.sections[0].figures.push(0);
  assert.deepEqual(totals(b), {
    questions: 2,
    minutes: 14,
    figures: 1,
    total: 9,
  });
  const student = pages(b, false),
    teacher = pages(b, true);
  assert.equal(student.length, 3);
  assert.doesNotMatch(
    JSON.stringify(student),
    /PRIVATE KEY|FACULTY ONLY|SECRET STEPS/,
  );
  assert.match(JSON.stringify(teacher), /PRIVATE KEY/);
  assert.ok((await word(build(), false)).size > 1000);
  move(b.sections, 0, 1);
  move(b.sets, 0, 1);
  assert.deepEqual(problems(b, c), []);
});
test("staff-only workbook survives the workspace split without exposing keys", () => {
  const b = build(),
    { body, staff } = partition(
      JSON.stringify({ courses: [{ ...c, sheets: [b] }] }),
    );
  assert.doesNotMatch(body, /PRIVATE KEY|SECRET STEPS/);
  assert.equal(JSON.parse(hydrate(body, staff)).courses[0].sheets[0].id, b.id);
});
