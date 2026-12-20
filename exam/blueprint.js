import { available } from "../bank/service.js";
import { actor, canEdit, stamp, uid } from "../bank/model.js";
export const sum = (rows, fn) => rows.reduce((n, r) => n + fn(r), 0);
export const marks = (r) => r.take * r.marks;
export const offered = (r) => r.count * (r.or ? 2 : 1);
export const letter = (i) => String.fromCharCode(65 + i);
export const eligible = (c) =>
  available(c).filter(
    (q) =>
      q.text?.trim() &&
      q.answer?.trim() &&
      !q.report?.blocked &&
      c.chapters.some((ch) => ch.name === q.chapter),
  );
export function row(q, i = 0) {
  return {
    section: letter(i),
    chapter: q.chapter,
    level: q.level,
    type: q.type,
    marks: +q.marks,
    count: 1,
    take: 1,
    or: false,
    bloom: q.bloom || "Any",
    instructions: "",
  };
}
export const patterns = {
  Primary: [
    ["Picture matching", 5, 1],
    ["Matching", 5, 1],
    ["Fill in the blanks", 5, 1],
    ["Short answer", 5, 2],
  ],
  Secondary: [
    ["MCQ", 20, 1],
    ["Short answer", 10, 2],
    ["Long answer", 4, 5],
    ["Case study", 4, 5],
  ],
  "Higher secondary": [
    ["Short answer", 5, 2],
    ["Numerical", 5, 4],
    ["Long answer", 3, 10, true],
  ],
  Engineering: [
    ["Short answer", 10, 2],
    ["Long answer", 4, 10, true],
  ],
  Degree: [
    ["MCQ", 10, 1],
    ["Long answer", 2, 10],
    ["Case study", 2, 5],
    ["Accounting", 2, 5],
  ],
};
export function pattern(name, c) {
  return patterns[name].map(([type, count, marks, or = false], i) => ({
    ...row(
      {
        chapter: c.chapters[i % c.chapters.length].name,
        level: ["Easy", "Medium", "Hard", "Medium"][i],
        type,
        marks,
      },
      i,
    ),
    count,
    take: count,
    or,
  }));
}
export function start(c, db, cloud) {
  canEdit(cloud);
  if (!c.chapters.length) throw Error("Add a syllabus chapter first.");
  const bank = eligible(c);
  const rows = bank.slice(0, 5).map((q, i) => row(q, i));
  if (!rows.length)
    rows.push(
      row({
        chapter: c.chapters[0].name,
        type: "Short answer",
        level: "Easy",
        marks: 2,
      }),
    );
  return {
    id: uid(),
    course: c.bankId,
    author: actor(cloud),
    created: stamp(),
    version: 1,
    status: "Draft",
    events: [],
    sets: [],
    rows,
    config: {
      institution: c.institution || db.name,
      year: db.year,
      subject: c.subject,
      grade: c.grade || c.term || "General",
      title: "Term examination",
      code: "EX-" + uid().slice(0, 8).toUpperCase(),
      date: stamp().slice(0, 10),
      duration: 90,
      language: bank[0]?.language || "English",
      total: sum(rows, marks),
      copies: 1,
      overlap: 0,
      tolerance: 10,
      instructions: "Show all working. Marks are indicated in brackets.",
      font: "Georgia",
      size: 12,
      numbering: "Continuous",
      paper: "A4",
      seed: 1,
      grounded: false,
    },
  };
}
export function check(e) {
  const { rows, config: x } = e;
  const issues = [];
  if (
    new Set(rows.map((r) => r.section.trim().toLowerCase())).size !==
    rows.length
  )
    issues.push("Assign a unique section label to each row.");
  const valid = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
  if (
    ![
      "institution",
      "year",
      "subject",
      "grade",
      "title",
      "code",
      "date",
      "language",
    ].every((k) => String(x[k] ?? "").trim())
  )
    issues.push("Complete the examination details.");
  if (
    !valid(x.total, 1, 2000) ||
    !valid(x.duration, 1, 1440) ||
    !valid(x.copies, 1, 8) ||
    !valid(x.overlap, 0, 100) ||
    !valid(x.tolerance, 0, 120) ||
    !valid(x.seed, 0, 10000) ||
    !valid(x.size, 9, 18)
  )
    issues.push(
      "Check marks, duration, sets (1–8), overlap (0–100%), time tolerance (0–120), font (9–18) and seed.",
    );
  if (!rows.length || rows.length > 40 || sum(rows, offered) > 200)
    issues.push("Use 1–40 rows and at most 200 offered questions per set.");
  rows.forEach((r, i) => {
    if (
      !r.section?.trim() ||
      !r.chapter ||
      !r.level ||
      !r.type ||
      !valid(r.count, 1, 100) ||
      !valid(r.marks, 1, 1000) ||
      !valid(r.take, 1, r.count) ||
      (r.or && r.take !== r.count)
    )
      issues.push(
        "Row " +
          (i + 1) +
          ": check offered and required counts. Use OR or answer-any separately.",
      );
  });
  if (sum(rows, marks) !== x.total)
    issues.push(
      "Attempted marks " + sum(rows, marks) + " must equal " + x.total + ".",
    );
  return issues;
}
export function slots(e) {
  return e.rows.flatMap((r, i) =>
    Array.from({ length: offered(r) }, (_, j) => ({ r, i, j })),
  );
}
export function matches(q, r, x) {
  return (
    (!r.topic || q.topic === r.topic) &&
    q.chapter === r.chapter &&
    q.level === r.level &&
    q.type === r.type &&
    +q.marks === r.marks &&
    (r.bloom === "Any" || r.bloom === q.bloom) &&
    q.language === x.language &&
    (!x.grounded || q.references?.length > 0)
  );
}
