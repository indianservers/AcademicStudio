import {
  directoryRows,
  catalogueTopics,
} from "./catalog/explorer-directory.js";

export const pages = {
  1: ["subjects-and-topics", "Subjects & Topics"],
  2: ["syllabus-tracker", "Syllabus Tracker"],
  3: ["lesson-library", "Lesson Library"],
  4: ["question-bank", "Question Bank"],
  5: ["question-paper-studio", "Question Paper Studio"],
  6: ["worksheets", "Worksheet Studio"],
  7: ["analytics", "Academic Analytics"],
  8: ["settings", "Settings"],
  9: ["curricula", "Curricula & Syllabi"],
  10: ["knowledge-map", "Knowledge Map"],
  11: ["lesson-planning", "Lesson Planning"],
  12: ["tools", "Teaching Tools"],
  13: ["source-library", "Source Library"],
  14: ["academic-search", "Academic Search"],
  15: ["academic-graph", "Academic Graph"],
  16: ["subject-master", "Subject Master"],
  17: ["topics-studio", "Topics Studio"],
  22: ["administration", "Administration & Indexing"],
  23: ["document-processing", "Document Processing"],
};
export const tabs = [
  "syllabus",
  "lesson-plans",
  "question-bank",
  "worksheets",
  "workbooks",
  "mind-maps",
  "resources",
  "tracker",
];
export const slug = (s) =>
  String(s)
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .slice(0, 100)
    .replace(/^-|-$/g, "") || "item";
function context(x) {
  return [
    x.authority || x.board,
    x.regulation,
    x.stream,
    /^\d+$/.test(x.grade) ? "Class " + x.grade : x.grade,
    x.segment !== "School" && x.term ? "Term " + x.term : "",
    x.subject,
  ]
    .filter(Boolean)
    .join(" ");
}
export function signature(x) {
  return (
    x.mappingId ||
    [context(x), x.segment, x.courseCode, x.branch, x.programme].join("|")
  );
}
export function shortId(value) {
  let n = 2166136261;
  for (const ch of value) n = Math.imul(n ^ ch.codePointAt(0), 16777619);
  return (n >>> 0).toString(36);
}
export const subjects = new Map();
const paths = new Map(),
  school = new Map();
for (const x of directoryRows) {
  const key = signature(x);
  let path = "/syllabus/" + slug(context(x)) + "/";
  if (subjects.has(path)) path = path.slice(0, -1) + "-" + shortId(key) + "/";
  subjects.set(path, x);
  paths.set(key, path);
  if (x.segment === "School" && !school.has(context(x)))
    school.set(context(x), path);
}
export function subjectPath(x) {
  return (
    paths.get(signature(x)) ||
    (x.segment === "School" && !x.courseCode && school.get(context(x)))
  );
}
export const pagePath = (id) => (id ? "/" + pages[id][0] + "/" : "/");
export function metadata(path) {
  const x = subjects.get(path);
  if (x) {
    const list = x.chapters.length
      ? x.chapters.map((ch) => ch.name)
      : catalogueTopics(x);
    const title = context(x) + (x.courseCode ? " (" + x.courseCode + ")" : "");
    const label = x.chapters.length ? "Syllabus" : "Suggested topics";
    return {
      title: title + " | " + label,
      description: (
        "Explore " +
        title +
        " teaching resources. " +
        label +
        " includes " +
        list.slice(0, 4).join(", ") +
        "."
      ).slice(0, 200),
      list,
      index: !!x.chapters.length,
    };
  }
  const id = Object.keys(pages).find((i) => pagePath(i) === path);
  if (id)
    return {
      id: Number(id),
      title: pages[id][1],
      description:
        "Open " + pages[id][1] + " in your Academic Studio workspace.",
    };
  if (path === "/")
    return {
      title: "Teaching Resources, Lesson Plans & Worksheets",
      description:
        "Browse school and university syllabi, explore topics and prepare lesson plans, worksheets and question papers with Academic Studio.",
      index: true,
    };
  return {
    title: "Page unavailable",
    description: "Browse the Academic Studio subject directory.",
  };
}
