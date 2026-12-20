import test from "node:test";
import assert from "node:assert/strict";
import { generate, worksheet } from "./paper.js";
import { completeLesson, progress, validateDraft } from "./curriculum.js";
import handler from "./api/draft.js";
const base = { chapter: "Unit", level: "Easy" };
const bank = (marks) =>
  marks.map((marks, i) => ({
    ...base,
    marks,
    text: "Question " + i,
    answer: "Worked answer",
    approved: true,
  }));
const row = (marks) => [{ ...base, marks }];
test("backtracks across sets instead of using both fours together", () => {
  const sets = generate(bank([4, 3, 3, 4, 3, 3, 2]), row(10), 2);
  assert.deepEqual(
    sets.map((s) => s.map((q) => q.marks)),
    [
      [4, 3, 3],
      [4, 3, 3],
    ],
  );
});
test("four sets preserve 80-mark matrix, no repeated questions", () => {
  const rows = [
    [4, 6, 2],
    [4, 8, 4],
    [6, 8, 6],
    [4, 10, 6],
    [6, 4, 2],
  ].flatMap((r, i) =>
    r.map((marks, j) => ({
      marks,
      chapter: "Ch" + i,
      level: ["Easy", "Medium", "Hard"][j],
    })),
  );
  const pool = bank(Array(160).fill(2))
    .map((q, i) => ({ ...q, ...rows[Math.floor(i / 8) % 15] }))
    .slice(0, 120);
  const sets = generate(pool, rows, 4, false, true);
  for (const set of sets) {
    assert.deepEqual(
      set.map(({ marks, chapter, level }) => ({ marks, chapter, level })),
      rows,
    );
    assert.equal(
      set.reduce((n, q) => n + q.marks, 0),
      80,
    );
  }
  assert.equal(
    new Set(sets.flat().flatMap((q) => [q.text, q.alternative.text])).size,
    120,
  );
});
test("no duplicate or unapproved items count toward supply", () => {
  const pool = bank([2, 2, 2]);
  pool[1].approved = false;
  pool[2].text = " QUESTION  0 ";
  assert.throws(() => generate(pool, row(4)));
  assert.throws(() => generate(pool, row(2), 2));
  assert.equal(generate(pool, row(2), 2, true).length, 2);
  assert.throws(() => generate(pool, row(2), 1, false, true));
});
test("worksheet fits time and completed scope", () => {
  const opts = { selected: ["Unit"], completed: true, minutes: 5 };
  const ch = [{ name: "Unit", done: 1, topics: "a,b" }];
  const questions = bank([4, 2, 3]);
  assert.throws(() => worksheet(questions, ch, opts));
  ch[0].done = 2;
  assert.deepEqual(
    worksheet(questions, ch, opts).questions.map((q) => q.marks),
    [2, 3],
  );
});
test("approved lesson records once, forecast uses outstanding topics", () => {
  const c = {
    lessons: [{ chapter: "Unit", periods: 2 }],
    chapters: [
      {
        name: "Unit",
        topics: "x,y",
        done: 1,
        actual: 0,
        periods: 6,
        date: "2026-02-01",
      },
    ],
  };
  assert.throws(() => completeLesson(c, 0));
  c.lessons[0].approved = true;
  completeLesson(c, 0);
  assert.throws(() => completeLesson(c, 0));
  assert.deepEqual(progress(c, "2026-02-02", 3), {
    total: 2,
    done: 1,
    actual: 2,
    planned: 6,
    percent: 50,
    delayed: ["Unit"],
    targets: { "2026-02": 6 },
    remaining: 3,
    forecast: "2026-02-09",
  });
});
test("draft validation rejects malformed results", () => {
  assert.throws(() => validateDraft({ questions: [] }, true));
  assert.throws(() => validateDraft({ body: " " }, false));
  assert.throws(() => validateDraft({ questions: bank([-2]) }, true));
  assert.equal(validateDraft({ body: "Teach" }, false).body, "Teach");
});
test("AI endpoint rejects non POST requests", async () => {
  const res = {
    status(code) {
      assert.equal(code, 405);
      return this;
    },
    json() {},
  };
  await handler({ method: "GET" }, res);
});
import {
  stages,
  grades,
  boards,
  hierarchy,
  typesOfInstitution,
} from "./hierarchy.js";
import { outline, publish } from "./ingest.js";
test("educational structure covers school, training and higher education", () => {
  assert.deepEqual(grades.slice(0, 3), ["Nursery", "LKG", "UKG"]);
  for (let i = 1; i <= 12; i++) assert.ok(grades.includes(String(i)));
  for (const b of ["CBSE", "ICSE", "Cambridge", "IB", "State board"])
    assert.ok(boards.includes(b));
  for (const kind of [
    "Intermediate college",
    "Junior college",
    "Engineering college",
    "Degree college",
    "Autonomous college",
    "University",
  ])
    assert.ok(typesOfInstitution.includes(kind));
  for (const stage of stages) assert.equal(hierarchy({ stage }).length, 7);
  for (const stage of ["Professional", "Vocational"])
    assert.equal(hierarchy({ stage })[6], "Competencies");
  assert.equal(hierarchy({ stage: "Postgraduate" })[3], "Programme");
  assert.equal(hierarchy({ stage: "Early years" })[0], "Theme");
});
test("approval is atomic, checks conflicts and preserves source links", () => {
  const source = {
    id: "course1",
    units: outline(
      "Unit I: Basics\nOne, Two\n2 periods\nLearning outcomes: count\nUnit II: More\nThree",
    ),
  };
  assert.throws(() => publish(source, [{ name: "more" }], "2027-01-01"));
  const chapters = publish(source, [], "2027-01-01");
  assert.equal(chapters.length, 2);
  assert.equal(chapters[0].outcome, "count");
  assert.equal(chapters[0].periods, 2);
  assert.equal(chapters[1].source, "course1");
  assert.throws(() => publish({ ...source, approved: true }, [], "2027-01-01"));
  assert.throws(() => outline("  "));
});
