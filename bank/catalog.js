import { available, filter } from "./service.js";
import { student, canEdit } from "./model.js";

// Call with an already authorized workspace. A collection pins exact revisions.
export function paperCandidates(course, options = {}, cloud = {}) {
  canEdit(cloud);
  const {
    topic,
    marks,
    language,
    bloom,
    collectionId,
    exclude = [],
    offset = 0,
    limit = 50,
    grounded = false,
  } = options;
  if (
    !Number.isSafeInteger(offset) ||
    offset < 0 ||
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > 100
  )
    throw Error("Invalid page.");
  const active = available(course);
  let pool = active;
  if (collectionId) {
    const collection = course.collections?.find(
      (item) => item.id === collectionId,
    );
    if (!collection) throw Error("Unknown collection.");
    const byId = new Map(active.map((q) => [q.id, q]));
    pool = collection.ids.map((id) => byId.get(id));
    if (pool.some((q) => !q)) throw Error("Collection needs reassessment.");
  }
  const omit = new Set(exclude);
  const all = filter(pool, options).filter(
    (q) =>
      !omit.has(q.id) &&
      (!grounded || q.references?.length) &&
      (!topic || topic === q.topic) &&
      (!marks || Number(q.marks) === Number(marks)) &&
      (!language || language === q.language) &&
      (!bloom || bloom === q.bloom),
  );
  return {
    total: all.length,
    items: all
      .slice(offset, offset + limit)
      .map((q) => ({ ...student(q), options: [...q.options] })),
  };
}
