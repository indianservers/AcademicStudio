import { outlines, skillUnits, languageUnits } from "./cbse-outlines.js";
import rawSubjects from "./subjects.json" with { type: "json" };
import rawTopics from "./topics.json" with { type: "json" };
import courses from "./courses.json" with { type: "json" };
import sources from "./sources.json" with { type: "json" };

import baseMappings from "./school-mappings.json" with { type: "json" };
// Leave shared JSON modules unchanged, including during development reloads.
const topics = [...rawTopics];
const subjects = rawSubjects.map(s => s.school ? {...s,school:{...s.school,bands:{...s.school.bands}}} : s);
// Keep textbook topics in the same registry as imported school mappings.
const topicIds = new Map(topics.map(t=>[t.name, t.id]));
const usedIds = new Set(topicIds.values());
function registerTopic(title) {
  if (!topicIds.has(title)) {
    let id = "cbse-" + title.toLowerCase().replace(/[^\x00-\x7f]/gu,ch=>"-"+ch.codePointAt(0).toString(16)).replace(/[^a-z0-9]+/g,"-");
    while (usedIds.has(id)) id += "-2";
    usedIds.add(id);
    topics.push({id,name:title});
    topicIds.set(title,id);
  }
  return topicIds.get(title);
}
const schoolMappings = baseMappings.map(m=>{
  if (m.board !== "CBSE") return m;
  const named = outlines.get(m.grade+"/"+m.title);
  const chapters = named || (m.group === "Languages" ? languageUnits(m) : skillUnits(m));
  if (!chapters.length) return m;
  const previous = chapters.every(ch => ch.name.startsWith("2025–26") && ch.sourceUrl);
  return {...m,...(previous ? {year:"2025–26",url:chapters[0].sourceUrl.split("#")[0]} : {}),units: [...chapters.map(({name,topicDetails,sourceUrl,page,sections})=>({
    name,topicDetails,sourceUrl:sourceUrl||m.url,...(page ? {page} : {}),...(sections?.length ? {sections} : {}),topics:topicDetails.map(t=>registerTopic(t.title))
  })),...(named?[]:m.units)]};
});
const masters = new Map(subjects.map(s=>[s.id,s]));
for (const m of schoolMappings) {
  if (!m.units.some(u=>u.topicDetails)) continue;
  const s = masters.get(m.subjectId);
  const ids = m.units.flatMap(u=>u.topics);
  if (ids.length && s.structureOnly) delete s.structureOnly;
  s.topics = [...new Set([...s.topics,...ids])];
  s.school.bands[m.band] = [...new Set([...(s.school.bands[m.band]||[]),...ids])];
}
export const collections = { subjects, topics, courses, sources, schoolMappings };
export const schoolById = new Map(schoolMappings.map(m => [m.id, m]));
export function mappedChapters(units = [], reference = "") {
  return units.map(unit => {
    const topics = unit.topics.map(id => topicById.get(id).replaceAll(",", " ·"));
    const url = unit.sourceUrl || reference;
    return {
      ...(unit.topicDetails ? {topicDetails:structuredClone(unit.topicDetails)} : {}),
      ...(unit.sections ? {sections:structuredClone(unit.sections)} : {}),
      ...(url ? {sourceUrl: unit.page ? url.split("#")[0] + "#page=" + unit.page : url} : {}),
      name: unit.name, topics: topics.join(", "), periods: 0, actual: 0, done: 0, date: "", outcome: ""
    };
  });
}
export function courseContext(c) {
  const engineering = ["B.Tech", "M.Tech", "B.E."].includes(c.programme);
  return {
    segment: engineering ? "Engineering" : "Degree",
    institutionType: engineering ? "Engineering college" : "Degree college",
    stage: c.programme.startsWith("M") ? "Postgraduate" : "Undergraduate",
    grade:
      c.programme === c.branch ? c.programme : c.programme + " " + c.branch,
  };
}
export const topicById = new Map(topics.map((t) => [t.id, t.name]));
export const sourceById = new Map(sources.map((s) => [s.id, s]));
export const subjectById = masters;
export const bands = {
  E: "Nursery, LKG & UKG",
  P: "Classes 1–5",
  M: "Classes 6–8",
  S: "Classes 9–10",
  H: "Classes 11–12",
};
export const schoolSubjects = subjects.filter((s) => s.school);
export const boards = [
  ...new Set(schoolSubjects.flatMap((s) => s.school.tags)),
].sort();
export const byTopic = new Map(topics.map((t) => [t.id, []]));
for (const s of subjects) for (const id of s.topics) byTopic.get(id)?.push(s);
export const schoolTopics = (s, band) =>
  !s.school
    ? []
    : band
      ? s.school.bands[band] || []
      : [...new Set(Object.values(s.school.bands).flat())];
export const extracted = (s) => s.topics.filter((t) => !s.curated?.includes(t));
const terms = new Map(
  topics.map((t) => [t.id, [t.name, ...(t.aliases || [])].join(" ")]),
);
export const offerings = new Map(subjects.map((s) => [s.id, []]));
for (const m of courses) offerings.get(m.subjectId).push(m);
export const normalize = (s) =>
  s
    .toLowerCase()
    .replace(/c\+\+/g, "c plus plus")
    .replace(/&/g, " and ")
    .normalize("NFC")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
export function validate() {
  for (const [name, records] of Object.entries(collections)) {
    const ids = new Set();
    for (const r of records) {
      if (!/^[a-z0-9_-]+$/i.test(r.id) || ids.has(r.id))
        throw Error("Invalid or duplicate " + name + " ID " + r.id);
      ids.add(r.id);
      for (const t of [...(r.topics || []), ...(r.suggested || [])])
        if (!topicById.has(t)) throw Error("Unknown topic " + t);
    }
  }
  const names = new Map();
  for (const s of subjects) {
    if (
      new Set(s.topics).size !== s.topics.length ||
      s.curated?.some((t) => !s.topics.includes(t))
    )
      throw Error("Invalid topic links " + s.id);
    if (
      s.school &&
      (!s.school.tags.length ||
        (!schoolTopics(s).length && !s.schoolMappings?.length) ||
        Object.keys(s.school.bands).some((k) => !bands[k]) ||
        schoolTopics(s).some((t) => !s.topics.includes(t)))
    )
      throw Error("Invalid school tags " + s.id);
    if (
      !s.name ||
      (!s.topics.length &&
        !s.suggested.length &&
        !s.schoolMappings?.length && !(s.structureOnly && offerings.get(s.id).length))
    )
      throw Error("Incomplete subject " + s.id);
    for (const n of [s.name, ...s.aliases]) {
      const k = normalize(n);
      if (names.has(k) && names.get(k) !== s.id)
        throw Error("Ambiguous alias " + n);
      names.set(k, s.id);
    }
  }
  for (const m of schoolMappings) {
    const s = subjectById.get(m.subjectId);
    if (!s?.schoolMappings?.includes(m.id) || !s.school.tags.includes(m.board) ||
       !bands[m.band] || !/^https:\/\//.test(m.url) || !(+m.grade >= 1 && +m.grade <= 12) ||
       m.units.some(u => (!u.page && !u.sourceUrl?.startsWith("https://")) || u.topics.some(t => !schoolTopics(s,m.band).includes(t))))
      throw Error("Invalid board mapping " + m.id);
  }
  for (const c of courses) {
    const src = sourceById.get(c.source);
    if (
      !src || c.units?.some(u => u.topics.some(t => !c.topics.includes(t))) ||
      (c.structureSource && (sourceById.get(c.structureSource)?.university !== c.university ||
        sourceById.get(c.structureSource)?.regulation !== c.regulation || !(c.structurePage > 0))) ||
      !c.programme ||
      !c.branch ||
      src.university !== c.university ||
      src.regulation !== c.regulation ||
      !Number.isInteger(c.semester) ||
      c.semester < 1 ||
      c.semester > 8 ||
      !(c.page > 0) ||
      !subjectById.has(c.subjectId) ||
      c.topics.some((t) => !extracted(subjectById.get(c.subjectId)).includes(t))
    )
      throw Error("Invalid course " + c.id);
  }
}
export function search({
  q = "",
  university = "",
  programme = "",
  branch = "",
  regulation = "",
  semester = "",
  sector = "",
  board = "",
  band = "",
  grade = "",
  topic = "",
} = {}) {
  const term = normalize(q);
  const school = sector === "School" || board || band || grade;
  return (topic ? byTopic.get(topic) || [] : subjects).flatMap((s) => {
    const all = offerings.get(s.id);
    if (sector === "University" && !all.length) return [];
    if (school && (!s.school || (board && !s.school.tags.includes(board))))
      return [];
    const classes = (s.schoolMappings || []).map(id => schoolById.get(id)).filter(m =>
      (!board || m.board === board) && (!grade || m.grade === String(grade)) && (!band || m.band === band));
    if (grade && !classes.length) return [];
    const ids = school && (grade || (board && classes.length))
      ? [...new Set(classes.flatMap(m => m.units.flatMap(unit => unit.topics)))]
      : school
      ? schoolTopics(s, band)
      : (sector === "Engineering" ||
            sector === "University" ||
            programme ||
            branch ||
            university ||
            regulation ||
            semester) &&
          s.school
        ? extracted(s)
        : s.topics;
    if ((school && !ids.length && !classes.length) || (topic && !ids.includes(topic))) return [];
    const matches = all.filter(
      (c) =>
        (sector !== "Engineering" ||
          courseContext(c).segment === "Engineering") &&
        (!programme || programme === c.programme) &&
        (!university || university === c.university) &&
        (!branch || branch === c.branch) &&
        (!regulation || regulation === c.regulation) &&
        (!semester || Number(semester) === c.semester),
    );
    if (
      !matches.length &&
      (sector === "Engineering" ||
        programme ||
        university ||
        branch ||
        regulation ||
        semester)
    )
      return [];
    if (
      term &&
      !normalize(
        [
          s.name,
          ...s.aliases,
          ...classes.map(m => [m.board, m.title, m.code, ...m.units.map(u => u.name)].join(" ")),
          ...ids.map((t) => terms.get(t)),
          ...s.suggested.map((t) => topicById.get(t)),
          ...(school
            ? []
            : matches.map((t) =>
                [
                  t.code,
                  t.title,
                  t.university,
                  t.programme,
                  t.branch,
                  t.regulation,
                ].join(" "),
              )),
        ].join(" "),
      ).includes(term)
    )
      return [];
    return [{ s, matches, ids, classes }];
  });
}
