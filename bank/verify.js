import Fraction from "fraction.js";
import { normalize } from "../brain/search.js";
import { topics, levels, blooms, stamp } from "./model.js";
import { event } from "./service.js";
import { canEdit } from "./model.js";
const num = "[+-]?\\d{1,12}(?:\\.\\d{1,8})?";
export function solve(text) {
  const s = text
    .trim()
    .replace(/[−–]/g, "-")
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/[?.]$/, "")
    .replace(/^(solve|calculate|evaluate|find|what is)\s+/i, "")
    .replace(/\s/g, "");
  const match = (pattern) =>
    s.match(
      new RegExp("^" + pattern.replaceAll("#", "(" + num + ")") + "$", "i"),
    );
  let m;
  if ((m = match("#?x#=#"))) {
    if (!/^[+-]/.test(m[2])) return;
    const a = new Fraction(m[1] || 1),
      b = new Fraction(m[2]),
      c = new Fraction(m[3]);
    if (a.equals(0)) throw Error("Zero coefficient gives no unique solution.");
    const result = c.sub(b).div(a).toFraction();
    return {
      result,
      solution:
        "Subtract (" +
        m[2] +
        ") from both sides. Divide " +
        c.sub(b).toFraction() +
        " by " +
        a.toFraction() +
        " to obtain x = " +
        result +
        ".",
    };
  }
  if ((m = match("#([+*/-])#"))) {
    const a = new Fraction(m[1]),
      b = new Fraction(m[3]);
    const result =
      a[{ "+": "add", "-": "sub", "*": "mul", "/": "div" }[m[2]]](
        b,
      ).toFraction();
    return { result, solution: s + " = " + result };
  }
  if ((m = match("#%of#"))) {
    const result = new Fraction(m[1]).mul(m[2]).div(100).toFraction();
    return { result, solution: m[1] + " × " + m[2] + " ÷ 100 = " + result };
  }
  if ((m = match("meanof#((?:," + num + "){1,49})"))) {
    const values = (m[1] + m[2]).split(",");
    const total = values.reduce((a, b) => a.add(b), new Fraction(0));
    return {
      result: total.div(values.length).toFraction(),
      solution: "Divide " + total.toFraction() + " by " + values.length + ".",
    };
  }
  if ((m = match("simpleintereston#at#%for#years?"))) {
    const result = new Fraction(m[1]).mul(m[2]).mul(m[3]).div(100).toFraction();
    return {
      result,
      solution: m[1] + " × " + m[2] + " × " + m[3] + " / 100 = " + result,
    };
  }
  if ((m = match("convert#(km|m|cm|kg|g)to(km|m|cm|kg|g)"))) {
    const units = { km: 100000, m: 100, cm: 1, kg: 1000, g: 1 };
    const from = m[2].toLowerCase(),
      to = m[3].toLowerCase();
    if (from.endsWith("g") !== to.endsWith("g"))
      throw Error("Incompatible dimensions.");
    const result = new Fraction(m[1])
      .mul(units[from])
      .div(units[to])
      .toFraction();
    return {
      result,
      unit: to,
      solution:
        m[1] +
        " × " +
        units[from] +
        " / " +
        units[to] +
        " = " +
        result +
        " " +
        to,
    };
  }
}
export function duplicates(c, q) {
  const result = [];
  const words = (s) => new Set(normalize(s).match(/[\p{L}\p{N}]+/gu));
  const a = words(q.text);
  for (const t of c.questions) {
    if (
      t === q ||
      (t.family && t.family === q.family) ||
      ["Rejected", "Archived", "Superseded"].includes(t.status)
    )
      continue;
    if (normalize(t.text) === normalize(q.text))
      result.push({ id: t.id, exact: true });
    else if (a.size >= 4) {
      const b = words(t.text),
        n = [...a].filter((w) => b.has(w)).length;
      if (
        n / (a.size + b.size - n) >= 0.76 ||
        normalize(t.text).replace(/\d+/g, "#") ===
          normalize(q.text).replace(/\d+/g, "#")
      )
        result.push({ id: t.id, exact: false });
    }
  }
  return result;
}
export function verify(c, q) {
  const checks = [];
  const add = (method, status, detail) =>
    checks.push({ method, status, detail });
  const result = (method, yes, issue, ok) =>
    add(method, yes ? "Pass" : "Fail", yes ? ok : issue);
  result(
    "Structure",
    q.text.trim() &&
      q.answer?.trim() &&
      q.language &&
      q.type &&
      Number.isInteger(+q.marks) &&
      q.marks > 0 &&
      q.marks <= 1000,
    "Supply the question, key, language, format and positive integer marks.",
    "Required fields present.",
  );
  result(
    "Syllabus mapping",
    topics(c).some((t) => t.chapter === q.chapter && t.topic === q.topic),
    "Map to a current topic.",
    "Topic exists. Faculty must confirm relevance.",
  );
  if (["MCQ", "Multiple select", "True / False"].includes(q.type)) {
    const opts = (q.options || []).map(normalize),
      keys = (q.answer || "").split(";").map(normalize);
    result(
      "Option structure",
      opts.length >= 2 &&
        opts.every(Boolean) &&
        new Set(opts).size === opts.length &&
        keys.every((k) => opts.includes(k)) &&
        new Set(keys).size === keys.length &&
        (q.type === "Multiple select" || keys.length === 1) &&
        (q.type !== "True / False" || opts.length === 2),
      "Provide distinct choices and matching answer text. Separate multiple keys with semicolons.",
      "Key matches the supplied options.",
    );
    add(
      "Distractors",
      "Not verified",
      "Review plausibility and uniqueness of correct answers.",
    );
  }
  let math;
  try {
    math = solve(q.text);
  } catch (e) {
    add("Arithmetic", "Fail", e.message);
  }
  if (math) {
    let value = (q.answer || "").trim().replace(/^x\s*=\s*/i, "");
    if (math.unit) {
      result(
        "Units",
        value.endsWith(math.unit),
        "Expected " + math.unit,
        "Expected unit present.",
      );
      value = value.slice(0, -math.unit.length).trim();
    }
    try {
      if (!/^[+-]?\d{1,24}(?:[./]\d{1,24})?$/.test(value)) throw Error();
      result(
        "Exact arithmetic",
        new Fraction(value).equals(math.result),
        "Expected " + math.result + ". " + math.solution,
        math.solution,
      );
    } catch {
      add(
        "Exact arithmetic",
        "Fail",
        "Use a numeric answer or fraction. Expected " + math.result,
      );
    }
  } else
    add(
      "Answer correctness",
      "Not verified",
      q.type === "Programming"
        ? "No sandbox configured. Code was not executed."
        : "No supported deterministic solver. Review the key independently.",
    );
  if (q.type === "Accounting" && q.ledger) {
    try {
      const entries = q.ledger
        .trim()
        .split("\n")
        .map((line) => line.split(",").map((s) => s.trim()));
      if (
        !entries.every(
          (row) =>
            row.length === 2 &&
            row.every((v) => /^\d{1,12}(\.\d{1,2})?$/.test(v)),
        )
      )
        throw Error();
      const total = (i) =>
        entries.reduce((a, b) => a.add(b[i]), new Fraction(0));
      result(
        "Debit / credit",
        total(0).equals(total(1)) && !total(0).equals(0),
        "Totals must be equal and positive.",
        "Balanced totals only. Review account classification.",
      );
    } catch {
      add("Debit / credit", "Fail", "Use debit,credit per line.");
    }
  }
  add(
    "Language quality",
    q.text.length < 8 || q.text.includes("??") ? "Warning" : "Not verified",
    "Check clarity, assumptions and age suitability.",
  );
  add(
    "Solution consistency",
    "Not verified",
    q.solution
      ? "Compare the steps against the key."
      : "Add a worked solution if needed.",
  );
  result(
    "Classification",
    levels.includes(q.level) && blooms.includes(q.bloom) && +q.minutes > 0,
    "Specify difficulty, Bloom level and duration.",
    "Metadata present. Review cognitive demand.",
  );
  const matches = duplicates(c, q);
  add(
    "Duplicate risk",
    matches.some((x) => x.exact) ? "Fail" : matches.length ? "Warning" : "Pass",
    matches.length
      ? matches.length + " matches. Compare before publishing."
      : "No exact or lexical match found.",
  );
  const refs = q.references || [];
  if (q.knowledgeId || refs.length)
    result(
      "Source linkage",
      (!q.knowledgeId ||
        c.knowledge?.some(
          (k) =>
            k.id === q.knowledgeId &&
            k.approved &&
            k.owner === q.owner &&
            k.topic === q.topic &&
            k.chapter === q.chapter,
        )) &&
        refs.every((r) =>
          c.sources?.some(
            (s) =>
              s.id === r.sourceId &&
              s.owner === q.owner &&
              s.approved &&
              s.version === r.version,
          ),
        ),
      "Source or knowledge changed. Recreate from approved material.",
      "Record versions match. Verify factual support manually.",
    );
  else
    add("Source support", "Not verified", "No approved source was attached.");
  add(
    "Faculty review",
    q.status === "Published" || q.status === "Approved"
      ? "Pass"
      : "Not verified",
    "Recorded separately from automatic checks.",
  );
  return {
    at: stamp(),
    validator: "3.1",
    checks,
    matches,
    blocked: checks.some((x) => x.status === "Fail"),
  };
}
export function transition(c, q, to, cloud, note = "") {
  canEdit(cloud);
  const allowed = {
    Draft: ["Validated", "Archived"],
    Correction: ["Archived"],
    Failed: ["Validated", "Archived"],
    Validated: ["In review", "Archived"],
    "In review": ["Approved", "Correction", "Rejected"],
    Approved: ["Published", "Correction"],
    Published: ["Archived"],
  };
  if (!allowed[q.status]?.includes(to))
    throw Error("Invalid review transition.");
  if (["Correction", "Rejected", "Approved"].includes(to) && !note.trim())
    throw Error("Enter a faculty review comment.");
  if (!["Correction", "Rejected", "Archived"].includes(to)) {
    q.report = verify(c, q);
    if (q.report.blocked) to = "Failed";
  }
  if (to === "Published")
    for (const t of c.questions)
      if (t.family === q.family && t.approved) event(t, cloud, "Superseded");
  event(q, cloud, to, note);
  return q;
}
