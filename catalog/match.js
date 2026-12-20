import { collections, normalize } from "./data.js";
const lookup = new Map();
for (const s of collections.subjects) {
  for (const term of [s.id, s.name, ...s.aliases]) {
    const key = normalize(term);
    if (!lookup.has(key)) lookup.set(key, new Set());
    lookup.get(key).add(s);
  }
}
export function matchTitle(title) {
  const key = normalize(title);
  const exact = lookup.get(key);
  if (exact?.size === 1) {
    const subject = [...exact][0];
    return {
      subjectId: subject.id,
      master: subject.name,
      status: "Exact title or alias",
      candidates: "",
    };
  }
  const words = (t) =>
    new Set(
      normalize(t)
        .split(" ")
        .filter(
          (w) =>
            w.length > 1 &&
            !["of", "in", "to", "and", "the", "for", "with"].includes(w),
        ),
    );
  const a = words(key);
  const ranked = collections.subjects
    .map((s) => {
      const b = words(s.name);
      const shared = [...a].filter((w) => b.has(w)).length;
      return { s, score: shared / (a.size + b.size - shared || 1) };
    })
    .filter((i) => i.score >= 0.45)
    .sort((a, b) => b.score - a.score);
  return {
    subjectId: "",
    master: "",
    status: "Review required",
    candidates: ranked
      .slice(0, 3)
      .map((i) => i.s.name)
      .join(" | "),
  };
}
export async function matchCSV(file) {
  if (file.size > 2000000) throw Error("Use a CSV file under 2 MB.");
  const { default: Papa } = await import("papaparse");
  const data = Papa.parse(await file.text(), {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (s) => s.trim(),
  });
  if (
    data.errors.length ||
    !data.meta.fields.includes("title") ||
    !data.data.length ||
    data.data.length > 3000
  )
    throw Error("Use 1–3,000 valid CSV records with a title column.");
  const rows = data.data.map((row) => ({ ...row, ...matchTitle(row.title) }));
  const csv = Papa.unparse(rows, { escapeFormulae: true });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
  );
  a.download = "subject-matches.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 15000);
  return (
    rows.filter((r) => !r.subjectId).length +
    " of " +
    rows.length +
    " names need review. Check syllabus compatibility before mapping. No records changed."
  );
}
