import { performance } from "node:perf_hooks";
import { cpus } from "node:os";
import { fixture } from "./demo.js";
import { assemble, validate, inventory } from "./engine.js";
import { check } from "./blueprint.js";
function time(fn) {
  const durations = [];
  for (let i = 0; i < 21; i++) {
    const t = performance.now();
    fn();
    durations.push(performance.now() - t);
  }
  return +durations.sort((a, b) => a - b)[10].toFixed(3);
}
console.log(process.version, cpus()[0].model);
for (const n of [100, 1000, 5000]) {
  const { c, e } = fixture();
  const base = c.questions;
  c.questions = Array.from({ length: n }, (_, i) => {
    const q = base[i % base.length];
    return {
      ...q,
      id: String(i),
      family: String(i),
      variationFamily: String(i),
      text: "Item " + i + " " + q.text,
    };
  });
  const one = { ...e, config: { ...e.config, copies: 1 } };
  const sets = assemble(c, e);
  console.log({
    n,
    check: time(() => check(e)),
    stock: time(() => inventory(c, e)),
    one: time(() => assemble(c, one)),
    four: time(() => assemble(c, e)),
    validate: time(() => validate(c, { ...e, sets })),
  });
}
