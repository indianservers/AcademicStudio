export function outline(text) {
  const units = [];
  let unit;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/^[\s•*#-]+/, "").trim();
    if (!line) continue;
    const heading = line.match(
      /^(?:unit|module|chapter|section|lesson)\s*(?:no\.?\s*)?(?:[ivxlcdm]+|\d+)\b[\s:–—.-]*(.*)/i,
    );
    if (heading || !unit) {
      unit = {
        name: heading?.[1] || line,
        topics: "",
        outcome: "",
        periods: 1,
        done: 0,
        actual: 0,
      };
      units.push(unit);
      if (heading) continue;
    }
    if (/^(learning )?outcomes?:/i.test(line)) {
      unit.outcome = line.slice(line.indexOf(":") + 1).trim();
      continue;
    }
    const p = line.match(/^(\d+)\s*(hours?|periods?)$/i);
    if (p) {
      unit.periods = +p[1];
      continue;
    }
    const next = line
      .replace(/^(topics?:|\d+(?:\.\d+)*[.)]?\s+)\s*/i, "")
      .replace(/;/g, ",");
    unit.topics = [unit.topics, next].filter(Boolean).join(", ");
  }
  if (!units.length)
    throw Error("No text found. Use a searchable PDF or text file.");
  return units;
}
export function publish(source, chapters, date) {
  if (source.approved || !source.units.length)
    throw Error("Review the source first.");
  const names = new Set(chapters.map((x) => x.name.toLowerCase().trim()));
  return source.units.map((unit) => {
    const name = unit.name.trim().toLowerCase();
    if (
      !name ||
      names.has(name) ||
      !unit.topics.split(",").some((t) => t.trim()) ||
      !(unit.periods > 0)
    )
      throw Error(
        "Each unit needs a unique title, topics and positive periods.",
      );
    names.add(name);
    return { ...unit, date, source: source.id };
  });
}
