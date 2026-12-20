import { letter } from "./blueprint.js";

export function distribution(items, key) {
  const counts = new Map();
  for (const item of items) {
    const label = item[key] || "Unmapped";
    counts.set(label, (counts.get(label) || 0) + 1);
  }
  return [...counts].map(([name, n]) => name + " × " + n).join(", ");
}
export function profiles(e) {
  return e.sets.map((set, i) => ({
    set: letter(i),
    topic: distribution(set, "topic"),
    bloom: distribution(set, "bloom"),
    type: distribution(set, "type"),
    outcomes: distribution(set, "outcome"),
    referenced: set.filter((q) => q.references?.length).length,
    estimated: set.filter((q) => !q.minutes).length,
    solutions: set.filter((q) => q.solution).length,
    steps: set.filter((q) => q.rubric).length,
  }));
}
export function moderation(exams) {
  const spans = [];
  let returned = 0;
  for (const exam of exams) {
    let submitted;
    for (const event of exam.events) {
      if (event.action === "Submit") submitted = Date.parse(event.at);
      if (
        ["Return", "Approve"].includes(event.action) &&
        Number.isFinite(submitted)
      ) {
        const ms = Date.parse(event.at) - submitted;
        if (ms >= 0) spans.push(ms);
        if (event.action === "Return") returned++;
        submitted = null;
      }
    }
  }
  return {
    returned,
    decisions: spans.length,
    meanMinutes: spans.length
      ? spans.reduce((a, b) => a + b, 0) / spans.length / 60000
      : null,
  };
}
