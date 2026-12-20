import { verify, duplicates } from "./verify.js";
import { filter, create } from "./service.js";
import { instances, sanitize } from "./exchange.js";
import { partition, migrate } from "./model.js";
import { cpus } from "node:os";
console.log(process.version, cpus()[0].model);
function time(fn, n = 1) {
  const t = performance.now();
  for (let i = 0; i < n; i++) fn();
  return +((performance.now() - t) / n).toFixed(3);
}
for (const size of [100, 1000, 5000]) {
  const c = {
    chapters: [{ name: "Arithmetic", topics: "Addition" }],
    questions: [],
    sheets: [],
    papers: [],
  };
  const db = migrate({ courses: [c] });
  const make = (i) =>
    create(
      c,
      {
        chapter: "Arithmetic",
        topic: "Addition",
        text: "Calculate " + i + " + 2.",
        answer: String(i + 2),
        type: "Numerical",
        level: "Easy",
        marks: 1,
        minutes: 1,
        bloom: "Apply",
        language: "English",
      },
      {},
    );
  for (let i = 0; i < size; i++) make(i);
  const q = { ...c.questions[0], id: "copy", family: "copy" };
  const search = time(() => filter(c.questions, { query: "Calculate 42" }), 10);
  const grid = time(
    () => filter(c.questions, { level: "Easy", status: "Draft" }).slice(0, 20),
    10,
  );
  const validation = time(() => verify(c, q), 10);
  const exact = duplicates(c, q).filter((x) => x.exact).length;
  const generation = time(() => instances(13, 30, 100), 10);
  const csv = Array.from({ length: 100 }, (_, i) => ({
    text: "Define term " + i,
  }));
  const ingest = time(() =>
    sanitize(JSON.parse(JSON.stringify(csv))).forEach((d) =>
      create(c, { ...d, chapter: "Arithmetic", topic: "Addition" }, {}),
    ),
  );
  const old = partition(JSON.stringify(db)).staff;
  make(size);
  const delta = [...partition(JSON.stringify(db)).staff].filter(
    ([k, v]) => old.get(k) !== v,
  ).length;
  console.log({
    size,
    search,
    grid,
    validation,
    exact,
    generation,
    ingest,
    delta,
  });
}
