import { profile } from "../hierarchy.js";
import { cache } from "./sources.js";

export const normalize = (text) =>
  String(text).normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
const terms = (text) => normalize(text).match(/[\p{L}\p{M}\p{N}]+/gu) || [];
export const chapterTopics = (x) =>
  x.topics
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
const category = (k) =>
  /definition/.test(k)
    ? "Definition"
    : /example/.test(k)
      ? "Example"
      : /formula|equation/.test(k)
        ? "Formula"
        : "Source";
export async function collect(courses, cloud, which = -1, signal) {
  const rows = [],
    warnings = [];
  const owner = cloud.owner || "local";
  if (
    cloud.user &&
    (!cloud.owner || !["Owner", "Editor", "Viewer"].includes(cloud.role))
  )
    throw Error("Workspace access unavailable.");
  for (const [ci, c] of courses.entries()) {
    if (which !== -1 && ci !== which) continue;
    const context = profile(c);
    const add = (type, title, text, details = {}) =>
      rows.push({
        type,
        title,
        text,
        ci,
        context,
        owner,
        id: rows.length,
        ...details,
      });
    for (const [xi, x] of c.chapters.entries()) {
      const details = { xi, chapter: x.name, reference: x.name };
      for (const topic of chapterTopics(x))
        add(
          "Topic",
          topic,
          [x.name, x.outcome, x.prerequisites].filter(Boolean).join(" · "),
          details,
        );
      if (x.outcome) add("Outcome", x.name, x.outcome, details);
    }
    for (const l of c.lessons)
      if (l.approved) add("Lesson", l.chapter, l.body, { reference: l.date });
    for (const k of c.knowledge || []) {
      if (
        !k.approved ||
        k.owner !== owner ||
        k.references.some(
          (r) =>
            !c.sources?.some(
              (s) =>
                s.id === r.sourceId &&
                s.approved &&
                s.owner === owner &&
                s.version === r.version,
            ),
        )
      )
        continue;
      add(
        "Knowledge unit",
        k.topic,
        [k.definition, k.explanation, k.example].filter(Boolean).join("\n"),
        { reference: k.chapter, chapter: k.chapter, kid: k.id },
      );
    }
    for (const [si, s] of (c.sources || []).entries()) {
      signal?.throwIfAborted();
      if (
        !s.approved ||
        (s.owner && s.owner !== owner) ||
        (s.status && s.status !== "completed")
      )
        continue;
      add(
        "Document",
        s.name,
        [s.kind, s.author, s.publisher, s.filename].filter(Boolean).join(" · "),
        { si, reference: s.filename || s.name },
      );
      if (!s.hash) continue;
      let chunks;
      try {
        chunks = cloud.user
          ? await cloud.results(s.id, "chunks")
          : (await cache(s.id))?.chunks;
      } catch (e) {
        if (e.code === "permission-denied") throw e;
      }
      if (!chunks?.length) {
        warnings.push(s.name);
        continue;
      }
      for (const [ordinal, ch] of chunks.entries()) {
        if (
          ch.owner !== owner ||
          ch.sourceId !== s.id ||
          ch.version !== s.version ||
          ch.scope !== s.scope
        )
          continue;
        const reference = [
          s.name,
          ch.section,
          ch.pageStart ? "p. " + ch.pageStart : null,
        ]
          .filter(Boolean)
          .join(" · ");
        add(category(ch.kind), ch.section || s.name, ch.text, {
          si,
          ordinal,
          reference,
          chunk: ch,
          source: s.name,
        });
      }
    }
  }
  return { rows, warnings };
}
export function keywordIndex(docs) {
  const postings = new Map(),
    lengths = new Map();
  let total = 0;
  for (const d of docs) {
    let n = 0;
    for (const [text, weight] of [
      [d.title, 3],
      [d.text, 1],
      [d.context + " " + (d.reference || ""), 0.45],
    ]) {
      for (const t of terms(text)) {
        if (!postings.has(t)) postings.set(t, new Map());
        const p = postings.get(t);
        p.set(d, (p.get(d) || 0) + weight);
        n++;
      }
    }
    lengths.set(d, n);
    total += n;
  }
  return (query) => {
    const q = normalize(query);
    if (!q) return docs.map((d) => ({ d, score: 0 }));
    const scores = new Map(),
      avg = total / docs.length || 1;
    for (const t of new Set(terms(q))) {
      const p = postings.get(t);
      if (!p) continue;
      const idf = Math.log(1 + (docs.length - p.size + 0.5) / (p.size + 0.5));
      for (const [d, tf] of p)
        scores.set(
          d,
          (scores.get(d) || 0) +
            (idf * (tf * 2.2)) /
              (tf + 1.2 * (0.25 + (0.75 * lengths.get(d)) / avg)),
        );
    }
    for (const d of docs)
      if (normalize(d.title + " " + d.text).includes(q))
        scores.set(d, (scores.get(d) || 0) + 4);
    return [...scores]
      .map(([d, score]) => ({ d, score }))
      .sort((a, b) => b.score - a.score);
  };
}
export function fuse(lists, k = 60) {
  const scores = new Map();
  for (const list of lists)
    list.forEach(({ d }, i) =>
      scores.set(d, (scores.get(d) || 0) + 1 / (k + i + 1)),
    );
  const seen = new Set();
  return [...scores.keys()]
    .sort((a, b) => scores.get(b) - scores.get(a))
    .filter((d) => {
      const key = JSON.stringify([
        d.ci,
        d.type,
        d.chunk?.hash || [d.title, d.text],
      ]);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}
export function evidenceFor(rows, course, chapter, topic) {
  const direct = rows.filter(
    (d) =>
      d.chunk &&
      d.ci === course.index &&
      (course.data.sources[d.si].linkedTopics?.includes(
        chapter + " / " + topic,
      ) ||
        (course.data.chapters.find((x) => x.name === chapter)?.source ===
          d.chunk.sourceId &&
          normalize(d.chunk.section).includes(normalize(chapter)))),
  );
  const relevant = direct.filter(
    (d) => !/^headings?$|^topics?$|^concepts?$/.test(d.chunk.kind),
  );
  const scores = new Map(
    keywordIndex(relevant)(topic).map((x) => [x.d, x.score]),
  );
  return relevant
    .filter(
      (d) =>
        normalize(d.text).includes(normalize(topic)) ||
        d.chunk.topics.some((t) => normalize(t) === normalize(topic)),
    )
    .sort((a, b) => (scores.get(b) || 0) - (scores.get(a) || 0));
}
export function citation(d) {
  return {
    sourceId: d.chunk.sourceId,
    source: d.source,
    version: d.chunk.version,
    chunkId: d.chunk.id,
    hash: d.chunk.hash,
    page: d.chunk.pageStart,
    section: d.chunk.section,
    excerpt: d.text.slice(0, 1600),
  };
}
export function propose(rows, course, chapter, topic) {
  const matches = evidenceFor(rows, course, chapter, topic);
  const definition = matches.find((d) => d.type === "Definition");
  const example = matches.find((d) => d.type === "Example");
  const explanation = matches.find(
    (d) => d.chunk.kind === "paragraph" && terms(d.text).length >= 5,
  );
  const refs = [definition, explanation, example].filter(Boolean);
  return {
    topic,
    chapter,
    definition: definition?.text.slice(0, 1600) || "",
    explanation: explanation?.text.slice(0, 1600) || "",
    example: example?.text.slice(0, 1600) || "",
    references: refs.map(citation),
  };
}
export function saveVersion(c, data, cloud, mode, approve = false) {
  if (cloud.role === "Viewer") throw Error("Read-only workspace.");
  const { chapter, topic, definition, explanation, example, references } = data;
  if (![definition, explanation, example].some((t) => t?.trim()))
    throw Error("Add material before saving.");
  if (
    !c.chapters.some(
      (x) => x.name === chapter && chapterTopics(x).includes(topic),
    )
  )
    throw Error("Choose an existing topic.");
  const owner = cloud.owner || "local";
  if (
    references.some(
      (r) =>
        !c.sources?.some(
          (s) =>
            s.id === r.sourceId &&
            s.approved &&
            s.owner === owner &&
            s.version === r.version,
        ),
    )
  )
    throw Error("Evidence is no longer approved.");
  c.knowledge ??= [];
  const prior = c.knowledge.find(
    (k) => k.topic === topic && k.chapter === chapter && k.owner === owner,
  );
  if (approve && (!prior || prior.id !== data.id || prior.approved))
    throw Error("Review the current draft before approval.");
  const actor = cloud.user?.uid || "local";
  const now = new Date().toISOString();
  const unit = {
    id: crypto.randomUUID(),
    owner,
    chapter,
    topic,
    definition,
    explanation,
    example,
    references,
    mode,
    context: profile(c),
    version: (prior?.version || 0) + 1,
    previous: prior?.id || null,
    createdAt: now,
    createdBy: actor,
    approved: approve,
  };
  if (approve) {
    unit.verifiedBy = actor;
    unit.verifiedAt = now;
    for (const k of c.knowledge)
      if (
        k.chapter === chapter &&
        k.topic === topic &&
        k.owner === owner &&
        k.approved
      ) {
        k.approved = false;
        k.superseded = true;
      }
  }
  c.knowledge.unshift(unit);
  return unit;
}
