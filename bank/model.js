import { chapterTopics } from "../brain/search.js";
export const levels = ["Easy", "Medium", "Hard"];
export const blooms = [
  "Remember",
  "Understand",
  "Apply",
  "Analyze",
  "Evaluate",
  "Create",
];
export const formats = [
  "Short answer",
  "MCQ",
  "Multiple select",
  "True / False",
  "Fill in the blanks",
  "Matching",
  "Long answer",
  "Numerical",
  "Diagram",
  "Case study",
  "Programming",
  "Accounting",
  "Oral prompt",
  "Observation",
  "Practical task",
  "Research analysis",
  "Translation",
  "Essay",
  "Proof",
  "Sequence",
  "Picture matching",
];
export const topics = (c) =>
  c.chapters.flatMap((ch) =>
    chapterTopics(ch).map((topic) => ({ chapter: ch.name, topic })),
  );
export const uid = () => crypto.randomUUID();
export const actor = (cloud) => cloud.user?.uid || "local";
export const owner = (cloud) => cloud.owner || "local";
export const stamp = () => new Date().toISOString();
export function migrate(db) {
  const unique = new Set();
  for (const c of db.courses) {
    if (!c.bankId || unique.has(c.bankId)) c.bankId = uid();
    unique.add(c.bankId);
    for (const q of c.questions) {
      q.id ??= uid();
      q.version ??= 1;
      q.status ??= q.approved ? "Published" : "Draft";
      q.origin ??= "Legacy";
      q.language ??= "English";
      q.options ??= [];
      q.events ??= [];
      q.family ??= q.id;
    }
  }
  return db;
}
const fields = [
  "exams",
  "questions",
  "papers",
  "sheets",
  "collections",
  "resources",
  "bankJobs",
  "templates",
  "imports",
];
export function partition(raw) {
  const shared = JSON.parse(raw),
    staff = new Map();
  for (const c of shared.courses) {
    const manifest = {};
    for (const field of fields) {
      const records = c[field] || [];
      manifest[field] = [];
      for (const [i, r] of records.entries()) {
        const key = field + "_" + c.bankId + "_" + (r.id || i);
        if (staff.has(key) || !/^[\w-]{1,240}$/.test(key))
          throw Error("Invalid or duplicate record ID.");
        staff.set(key, JSON.stringify({ course: c.bankId, field, r }));
        manifest[field].push(key);
      }
      delete c[field];
    }
    // Keep ordering separate so inserting a draft doesn't rewrite every question.
    staff.set("manifest_" + c.bankId, JSON.stringify(manifest));
    c.questions = [];
    c.sheets = [];
    c.papers = [];
  }
  return { body: JSON.stringify(shared), staff };
}
export function hydrate(body, staff) {
  const workspace = JSON.parse(body),
    courses = new Map(workspace.courses.map((c) => [c.bankId, c]));
  const seen = new Set();
  for (const c of workspace.courses) {
    const lists = JSON.parse(staff.get("manifest_" + c.bankId) || "null");
    if (lists && !Object.hasOwn(lists, "exams")) lists.exams = [];
    if (!lists || fields.some((f) => !Array.isArray(lists[f])))
      throw Error("Missing staff manifest.");
    for (const field of fields) {
      if (lists[field].length)
        c[field] = lists[field].map((key) => {
          const data = JSON.parse(staff.get(key) || "null");
          if (
            !data ||
            data.field !== field ||
            data.course !== c.bankId ||
            seen.has(key)
          )
            throw Error("Incomplete assessment records.");
          seen.add(key);
          return data.r;
        });
    }
  }
  if (seen.size + courses.size !== staff.size)
    throw Error("Unexpected staff records.");
  return JSON.stringify(workspace);
}
export function student(q) {
  const { id, version, text, options, marks, type, language, minutes } = q;
  return { id, version, text, options, marks, type, language, minutes };
}
export function display(q) {
  return [
    q.text,
    ...(q.options || []).map((o, i) => String.fromCharCode(65 + i) + ". " + o),
  ].join("\n");
}
export function canEdit(cloud) {
  if (
    (cloud.user && !["Owner", "Editor"].includes(cloud.role)) ||
    cloud.role === "Viewer"
  )
    throw Error("Faculty access required.");
}
