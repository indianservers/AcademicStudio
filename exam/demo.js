import { create } from "../bank/service.js";
import { transition } from "../bank/verify.js";
import { migrate } from "../bank/model.js";
import { start, row } from "./blueprint.js";
export function fixture(n = 18) {
  const c = {
    subject: "Mathematics",
    grade: "8",
    term: "2",
    section: "A",
    chapters: [
      { name: "Arithmetic", topics: "Products" },
      { name: "Algebra", topics: "Equations" },
    ],
    questions: [],
    papers: [],
    sheets: [],
    lessons: [],
  };
  const db = migrate({
    name: "Riverbend Practice School",
    year: "2026–27",
    courses: [c],
  });
  for (let i = 0; i < n; i++) {
    const a = i + 3,
      b = 2 + (i % 7);
    for (const data of [
      {
        text: "Calculate " + a + " × " + b + ".",
        answer: String(a * b),
        solution:
          "Add " + a + " a total of " + b + " times to obtain " + a * b + ".",
        chapter: "Arithmetic",
        topic: "Products",
        marks: 2,
        level: "Easy",
      },
      {
        text: "Solve " + b + "x + " + a + " = " + (a + b * a) + ".",
        answer: String(a),
        solution:
          "Subtract " +
          a +
          " to get " +
          b +
          "x = " +
          b * a +
          ". Divide both sides by " +
          b +
          " to obtain x = " +
          a +
          ".",
        chapter: "Algebra",
        topic: "Equations",
        marks: 4,
        level: "Medium",
      },
    ]) {
      const q = create(
        c,
        {
          ...data,
          type: "Numerical",
          language: "English",
          bloom: "Apply",
          minutes: data.marks * 2,
        },
        {},
      );
      for (const status of ["Validated", "In review", "Approved", "Published"])
        transition(c, q, status, {}, "Synthetic workflow test");
    }
  }
  const e = start(c, db, {});
  Object.assign(e.config, {
    title: "Synthetic practice assessment",
    code: "MATH-08",
    total: 12,
    duration: 30,
    copies: 4,
    date: "2027-01-15",
  });
  e.rows = [
    { ...row(c.questions[1]), count: 3, take: 2, instructions: "" },
    {
      ...row(c.questions[0], 1),
      count: 2,
      take: 2,
      or: true,
      instructions: "Show each step of your solution.",
    },
  ];
  return { db, c, e };
}
