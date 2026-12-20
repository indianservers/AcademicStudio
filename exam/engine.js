import {
  eligible,
  slots,
  check,
  matches,
  offered,
  sum,
  letter,
} from "./blueprint.js";
import { normalize } from "../brain/search.js";
export const minutes = (q) => Number(q.minutes) || +q.marks * 2;
const family = (q) => q.variationFamily || q.family || q.id;
const stem = (q) => normalize(q.text);
const same = (a, b) =>
  family(a) === family(b) || stem(a) === stem(b) || a.id === b.id;
export const snapshot = (q) =>
  Object.fromEntries(
    [
      "id",
      "family",
      "variationFamily",
      "version",
      "text",
      "options",
      "answer",
      "solution",
      "marks",
      "chapter",
      "topic",
      "bloom",
      "level",
      "minutes",
      "type",
      "language",
      "references",
      "knowledgeId",
    ]
      .filter((k) => q[k] != null)
      .map((k) => [k, structuredClone(q[k])]),
  );
export function inventory(c, e) {
  const bank = eligible(c);
  return e.rows.map((r) => {
    const pool = bank.filter((q) => matches(q, r, e.config));
    return {
      pool,
      required: offered(r) * (e.config.overlap ? 1 : e.config.copies),
    };
  });
}
export function duration(e, set) {
  let at = 0;
  return sum(e.rows, (r) => {
    const times = [];
    for (let n = 0; n < r.count; n++) {
      const a = minutes(set[at++]);
      times.push(r.or ? Math.max(a, minutes(set[at++])) : a);
    }
    return times
      .sort((a, b) => b - a)
      .slice(0, r.take)
      .reduce((a, b) => a + b, 0);
  });
}
export function compare(e) {
  return e.sets.flatMap((set, i) =>
    e.sets.slice(0, i).map((other, j) => {
      const common = set.filter((a) => other.some((b) => same(a, b))).length;
      return {
        pair: letter(j) + " / " + letter(i),
        common,
        percent: (100 * common) / set.length,
        delta: Math.abs(duration(e, set) - duration(e, other)),
      };
    }),
  );
}
export function validate(c, e) {
  const issues = check(e);
  if (issues.length) return issues;
  const list = slots(e),
    bank = new Map(eligible(c).map((q) => [q.id, q]));
  if (
    e.sets.length !== e.config.copies ||
    e.sets.some((set) => set.length !== list.length)
  )
    return ["Generate every set against this blueprint."];
  for (const [s, set] of e.sets.entries()) {
    for (const [i, q] of set.entries()) {
      const now = bank.get(q.id);
      if (
        !now ||
        !matches(now, list[i].r, e.config) ||
        JSON.stringify(snapshot(now)) !== JSON.stringify(snapshot(q))
      )
        issues.push(
          letter(s) +
            " item " +
            (i + 1) +
            " is incompatible, changed or no longer published.",
        );
      if (set.slice(0, i).some((b) => same(q, b)))
        issues.push(letter(s) + " contains a duplicate or variation.");
      if (
        q.rubric &&
        (!q.rubric.every(
          (t) => Number.isInteger(t.points) && t.points > 0 && t.label.trim(),
        ) ||
          sum(q.rubric, (t) => t.points) !== +q.marks)
      )
        issues.push("Marking steps must add up to the question marks.");
    }
    if (duration(e, set) > e.config.duration)
      issues.push(letter(s) + " exceeds the time budget.");
  }
  for (const p of compare(e)) {
    if (p.percent > e.config.overlap)
      issues.push(p.pair + " exceeds allowed overlap.");
    if (p.delta > e.config.tolerance)
      issues.push(p.pair + " exceeds duration tolerance.");
  }
  return [...new Set(issues)];
}
export function assemble(c, e, refresh = -1) {
  const issues = check(e);
  if (issues.length) throw Error(issues.join(" "));
  const list = slots(e),
    stock = inventory(c, e),
    x = e.config;
  const need = stock.flatMap(({ pool, required }, i) =>
    pool.length < required
      ? [
          "Row " +
            (i + 1) +
            ": need " +
            required +
            ", found " +
            pool.length +
            " current publications.",
        ]
      : [],
  );
  if (need.length) throw Error(need.join(" "));
  let seed = x.seed;
  const random = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  for (const { pool } of stock)
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
  const sets = Array.from({ length: x.copies }, () => []);
  const requests = sets
    .flatMap((_, s) =>
      list.map(({ i }, k) => {
        const old = e.sets[s]?.[k],
          fixed = old && (old.locked || (refresh >= 0 && refresh !== s));
        const pool = stock[i].pool;
        if (
          fixed &&
          !pool.some(
            (q) =>
              q.id === old.id &&
              JSON.stringify(snapshot(q)) === JSON.stringify(snapshot(old)),
          )
        )
          throw Error("A pinned question is stale. Unlock or revise first.");
        return { s, k, pool: fixed ? [old] : pool, fixed, old };
      }),
    )
    .sort((a, b) => a.pool.length - b.pool.length);
  let budget = 250000;
  const used = new Map(),
    prior = sets.map(() => new Set()),
    texts = sets.map(() => new Set());
  const overlaps = sets.map(() => sets.map(() => 0));
  function solve(n) {
    if (n === requests.length) {
      const times = sets.map((set) => duration(e, set));
      return (
        Math.max(...times) <= x.duration &&
        Math.max(...times) - Math.min(...times) <= x.tolerance
      );
    }
    const { s, k, pool, fixed, old } = requests[n];
    for (let j = 0; j < pool.length; j++) {
      if (--budget < 0)
        throw Error(
          "Search budget exhausted. Review time, overlap and inventory before retrying.",
        );
      const q = pool[(j + s) % pool.length],
        f = family(q),
        t = stem(q);
      if (prior[s].has(f) || texts[s].has(t) || (!x.overlap && used.has(f)))
        continue;
      const shared = [];
      for (let h = 0; h < sets.length; h++)
        if (prior[h].has(f) || texts[h].has(t)) shared.push(h);
      if (
        shared.some((h) => (overlaps[s][h] + 1) * 100 > x.overlap * list.length)
      )
        continue;
      if (!fixed && refresh === s && q.id === old?.id) continue;
      for (const h of shared) {
        overlaps[s][h]++;
        overlaps[h][s]++;
      }
      prior[s].add(f);
      texts[s].add(t);
      used.set(f, (used.get(f) || 0) + 1);
      sets[s][k] = q;
      if (solve(n + 1)) return true;
      prior[s].delete(f);
      texts[s].delete(t);
      if (used.get(f) === 1) used.delete(f);
      else used.set(f, used.get(f) - 1);
      for (const h of shared) {
        overlaps[s][h]--;
        overlaps[h][s]--;
      }
    }
    return false;
  }
  if (!solve(0))
    throw Error(
      "No complete assignment satisfies locks, distinct families, timing and overlap. Expand the bank or adjust targets.",
    );
  const result = sets.map((set, s) =>
    set.map((q, k) =>
      q.id === e.sets[s]?.[k]?.id ? structuredClone(e.sets[s][k]) : snapshot(q),
    ),
  );
  const errors = validate(c, { ...e, sets: result });
  if (errors.length) throw Error(errors.join(" "));
  return result;
}
export function replace(c, e, s, k, q) {
  if (e.status !== "Draft" || e.sets[s][k].locked)
    throw Error("Unlock the draft question first.");
  const sets = structuredClone(e.sets);
  sets[s][k] = snapshot(q);
  const errors = validate(c, { ...e, sets });
  if (errors.length) throw Error(errors.join(" "));
  return sets;
}
