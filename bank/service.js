import { actor, owner, stamp, uid, canEdit, topics } from "./model.js";
import { normalize } from "../brain/search.js";
export function event(q, cloud, status, note = "") {
  q.status = status;
  q.approved = status === "Published";
  q.events ??= [];
  q.events.push({ actor: actor(cloud), status, note, at: stamp() });
}
export function create(c, d, cloud, prior = null, variation = false) {
  canEdit(cloud);
  if (
    prior &&
    !variation &&
    c.questions.some(
      (q) =>
        q.parent === prior.id &&
        q.family === prior.family &&
        !["Rejected", "Archived", "Superseded"].includes(q.status),
    )
  )
    throw Error("A newer revision exists. Open that revision first.");
  if (!d.text?.trim() || !d.chapter)
    throw Error("Enter the question and select a unit.");
  const version =
    prior && !variation
      ? Math.max(
          ...c.questions
            .filter((q) => q.family === prior.family)
            .map((q) => q.version),
        ) + 1
      : 1;
  const id = uid();
  const q = {
    ...d,
    owner: owner(cloud),
    id,
    version,
    family: prior && !variation ? prior.family : id,
    parent: prior?.id || null,
    variationFamily: prior?.variationFamily || prior?.family || id,
    createdBy: actor(cloud),
    createdAt: stamp(),
    events: [],
    origin: d.origin || "Manual",
    options: d.options || [],
    references: d.references || [],
    approved: false,
  };
  event(q, cloud, "Draft");
  c.questions.unshift(q);
  return q;
}
export function current(c, q) {
  if (!q.approved || q.status !== "Published") return false;
  if (
    q.topic &&
    !topics(c).some((t) => t.chapter === q.chapter && t.topic === q.topic)
  )
    return false;
  if (
    q.knowledgeId &&
    !c.knowledge?.some(
      (k) =>
        k.approved &&
        k.id === q.knowledgeId &&
        k.owner === q.owner &&
        k.topic === q.topic &&
        k.chapter === q.chapter,
    )
  )
    return false;
  return (q.references || []).every((r) =>
    c.sources?.some(
      (s) =>
        s.id === r.sourceId &&
        s.approved &&
        s.version === r.version &&
        s.owner === q.owner,
    ),
  );
}
export const available = (c) => c.questions.filter((q) => current(c, q));
export function knowledge(c, t, cloud) {
  return c.knowledge?.find(
    (k) =>
      k.owner === owner(cloud) &&
      k.approved &&
      k.chapter === t.chapter &&
      k.topic === t.topic &&
      k.references.every((r) =>
        c.sources?.some(
          (s) =>
            s.id === r.sourceId &&
            s.owner === k.owner &&
            s.approved &&
            s.version === r.version,
        ),
      ),
  );
}
export function coverage(c) {
  const index = new Map();
  for (const q of available(c)) {
    const k = JSON.stringify([q.chapter, q.topic]);
    if (!index.has(k)) index.set(k, []);
    index.get(k).push(q);
  }
  return topics(c).map((t) => {
    const items = index.get(JSON.stringify([t.chapter, t.topic])) || [];
    return {
      ...t,
      count: items.length,
      marks: items.reduce((a, q) => a + Number(q.marks), 0),
      types: [...new Set(items.map((q) => q.type))],
      levels: new Set(items.map((q) => q.level)).size,
    };
  });
}
export function filter(
  items,
  { query = "", chapter = "", level = "", status = "", type = "" } = {},
) {
  const needle = normalize(query);
  return items.filter(
    (q) =>
      (!chapter || q.chapter === chapter) &&
      (!level || q.level === level) &&
      (!status || q.status === status) &&
      (!type || q.type === type) &&
      (!needle ||
        normalize(
          [
            q.text,
            q.chapter,
            q.topic,
            q.exam,
            q.tags,
            q.bloom,
            q.language,
          ].join(" "),
        ).includes(needle)),
  );
}
export function job(c, cloud, label, count, details = {}) {
  c.bankJobs ??= [];
  c.bankJobs.unshift({
    id: uid(),
    createdAt: stamp(),
    actor: actor(cloud),
    label,
    count,
    ...details,
  });
}
