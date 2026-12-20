import { identity } from "./graph.js";
import { collect, keywordIndex, normalize, citation } from "./search.js";
import { pathFor } from "./graph.js";
export const modes = [
  "Source-grounded",
  "Simple explanation",
  "Detailed explanation",
  "Technical explanation",
  "Teaching steps",
  "Revision",
];
export async function retrieve(db, cloud, g, n, question) {
  if (
    g.owner !== identity(cloud) ||
    n.owner !== g.owner ||
    g.byId.get(n.id) !== n ||
    db.courses[n.ci]?.graphKey !== JSON.parse(n.id)[0]
  )
    throw Error("Invalid topic scope.");
  if (cloud.user) await cloud.checkAccess();
  const { rows, warnings } = await collect(db.courses, cloud, n.ci);
  const selected = rows.filter(
    (d) =>
      d.chunk &&
      !(
        d.chunk.kind === "paragraph" && d.text.trim().split(/\s+/).length < 5
      ) &&
      n.evidence.some((s) => s.id === d.chunk.sourceId) &&
      (normalize(d.text).includes(normalize(n.title)) ||
        d.chunk.topics.some((t) => normalize(t) === normalize(n.title)) ||
        n.verified?.references.some((r) => r.chunkId === d.chunk.id)) &&
      !/^(heading|topics?|concepts?)$/.test(d.chunk.kind),
  );
  const terms = normalize(question)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(
      (t) =>
        t.length > 2 &&
        ![
          "what",
          "how",
          "the",
          "this",
          "does",
          "are",
          "for",
          "and",
          "please",
          "explain",
          "define",
          "give",
          "about",
          "why",
          "can",
          "you",
          "tell",
        ].includes(t),
    );
  const seen = new Set();
  const ranked = keywordIndex(selected)(question + " " + n.title)
    .map((r) => r.d)
    .filter((d) => {
      if (seen.has(d.chunk.hash)) return false;
      seen.add(d.chunk.hash);
      return true;
    });
  const relevant = (text) =>
    !terms.length || terms.some((t) => normalize(text).includes(t));
  const passages = ranked
    .filter((d) =>
      relevant(d.text + " " + d.title + " " + d.chunk.topics.join(" ")),
    )
    .slice(0, 4)
    .map((d) => ({ ...citation(d), si: d.si, ordinal: d.ordinal }));
  const unit = n.verified;
  const knowledge = unit
    ? [unit.definition, unit.explanation, unit.example]
        .filter(Boolean)
        .join("\n")
    : "";
  const path = pathFor(g, n.id);
  const facts = [];
  if (knowledge && relevant(n.title + " " + knowledge))
    facts.push({
      label: "Faculty-approved unit v" + unit.version,
      text: knowledge.slice(0, 2000),
    });
  if (/prerequisite|before|path|order/i.test(question) && path.order.length > 1)
    facts.push({
      label: "Approved graph",
      text: path.order.map((x) => x.title).join(" → "),
    });
  if (/gap|missing|readiness/i.test(question))
    facts.push({ label: "Topic status", text: n.status });
  return { question, passages, facts, warnings };
}
export function validateSynthesis(data, count) {
  if (
    typeof data?.answer !== "string" ||
    !data.answer.trim() ||
    data.answer.length > 3000 ||
    !Array.isArray(data.citations) ||
    !data.citations.length ||
    data.citations.some((i) => !Number.isInteger(i) || i < 1 || i > count)
  )
    throw Error("Missing or invalid source references.");
  return { answer: data.answer, citations: [...new Set(data.citations)] };
}
export async function synthesize(cloud, node, answer, mode) {
  if (!cloud.user)
    throw Error(
      "Sign in to use AI synthesis. Source-grounded mode is available locally.",
    );
  if (!answer.passages.length) throw Error("No approved passages available.");
  const res = await fetch("/api/draft", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + (await cloud.token()),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      bank: false,
      assistant: true,
      mode,
      question: answer.question,
      topic: node.title,
      academicContext: node.context,
      passages: answer.passages.map((r) => r.excerpt),
    }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Error(json.error || "AI unavailable.");
  return {
    ...validateSynthesis(json.data, answer.passages.length),
    usage: json.usage,
  };
}
