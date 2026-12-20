import { identity, validateQuestion } from "./curriculum.js";

export function approvedBank(bank) {
  const seen = new Set();
  return bank.filter((q) => {
    if (q.approved !== true) return false;
    validateQuestion(q);
    const id = identity(q.text);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

// Solve all sets jointly. Grouping by marks avoids searching permutations
// of interchangeable questions. Each slot consumes one or two questions.
function allocate(pool, target, count, choice, rng) {
  const groups = new Map();
  for (const q of pool) {
    const m = +q.marks;
    if (m > target) continue;
    if (!groups.has(m)) groups.set(m, []);
    groups.get(m).push(q);
  }
  const weights = [...groups.keys()].sort((a, b) => b - a);
  const stock = weights.map((m) =>
    Math.floor(groups.get(m).length / (choice ? 2 : 1)),
  );
  if (weights.reduce((n, m, i) => n + m * stock[i], 0) < target * count)
    return null;
  const plan = Array.from({ length: count }, () => []);
  let budget = 200000;
  function search(set, k, left) {
    if (--budget < 0)
      throw Error("Blueprint search limit reached. Narrow the question pool.");
    if (!left) return set + 1 === count || search(set + 1, 0, target);
    if (k === weights.length) return false;
    const m = weights[k];
    for (let n = Math.min(stock[k], Math.floor(left / m)); n >= 0; n--) {
      stock[k] -= n;
      plan[set][k] = n;
      if (search(set, k + 1, left - n * m)) return true;
      stock[k] += n;
      plan[set][k] = 0;
    }
    return false;
  }
  if (!search(0, 0, target)) return null;
  for (const group of groups.values()) {
    for (let i = group.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [group[i], group[j]] = [group[j], group[i]];
    }
  }
  return plan.map((row) =>
    row.flatMap((n, k) =>
      Array.from({ length: n }, () => {
        const group = groups.get(weights[k]),
          q = { ...group.pop() };
        if (choice) q.alternative = { ...group.pop() };
        return q;
      }),
    ),
  );
}

export function generate(
  bank,
  rows,
  count = 1,
  repeat = false,
  choice = false,
  rng = Math.random,
) {
  if (!Number.isInteger(count) || count < 1 || count > 4)
    throw Error("Use 1 to 4 sets.");
  const approved = approvedBank(bank),
    sets = Array.from({ length: count }, () => []);
  const seen = new Set();
  for (const { chapter, level, marks } of rows) {
    if (!Number.isInteger(marks) || marks < 0 || marks > 1000)
      throw Error("Invalid target marks.");
    if (!marks) continue;
    const id = JSON.stringify([chapter, level]);
    if (seen.has(id)) throw Error("Duplicate blueprint row.");
    seen.add(id);
    const pool = approved.filter(
      (q) => q.chapter === chapter && q.level === level,
    );
    let parts = allocate(pool, marks, count, choice, rng);
    if (!parts && repeat)
      parts = sets.map(() => allocate(pool, marks, 1, choice, rng)?.[0]);
    if (!parts || parts.some((part) => !part))
      throw Error(
        "Insufficient approved questions for " +
          chapter +
          " · " +
          level +
          " · " +
          marks +
          " marks per set.",
      );
    parts.forEach((part, i) => sets[i].push(...part));
  }
  if (!seen.size) throw Error("Enter at least one mark.");
  return sets;
}

export function worksheet(
  bank,
  chapters,
  { selected, completed = false, level, minutes, topic },
) {
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 600)
    throw Error("Use 1–600 minutes.");
  const eligible = new Set(
    chapters
      .filter(
        (x) =>
          selected.includes(x.name) &&
          (!completed ||
            x.done >= x.topics.split(",").filter((t) => t.trim()).length),
      )
      .map((x) => x.name),
  );
  const pool = approvedBank(bank).filter(
    (q) =>
      eligible.has(q.chapter) &&
      (!level || q.level === level) &&
      (!topic || q.topic === topic),
  );
  // Maximize time used, breaking ties in favour of more practice items.
  const best = Array(minutes + 1);
  best[0] = [];
  for (const q of pool) {
    const cost = Number(
      q.minutes ||
        Math.ceil(q.marks * { Easy: 1, Medium: 1.5, Hard: 2 }[q.level]),
    );
    if (!Number.isInteger(cost) || cost < 1)
      throw Error("Invalid question duration.");
    for (let t = minutes; t >= cost; t--) {
      const prev = best[t - cost];
      if (prev && (!best[t] || prev.length + 1 > best[t].length))
        best[t] = [...prev, { ...q }];
    }
  }
  const used = best.findLastIndex(Boolean);
  if (!used) throw Error("No matching approved questions fit this time limit.");
  return { questions: best[used], used };
}
