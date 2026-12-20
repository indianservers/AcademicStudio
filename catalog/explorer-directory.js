import {
  boards,
  mappedChapters,
  schoolSubjects,
  topicById,
  collections,
  courseContext,
  sourceById,
} from "./data.js";
import directory from "./directory.json" with { type: "json" };
import { additions } from "./university-directory.js";

const degreeNames = {
  BCA_NEW: "BCA",
  BCOMF: "B.Com",
  BSCM: "B.Sc",
  BAFPS: "BA Political Science",
  BAFEG: "BA English",
  BAFHI: "BA History",
  BAFSO: "BA Sociology",
  BBA: "BBA",
  BFTTM: "Tourism & Travel Management",
  MCOM: "M.Com",
};
const preferred = [
  "Mathematics",
  "Science",
  "English",
  "English - Language and Literature",
  "Social Science",
  "Social Studies",
  "Hindi",
  "Hindi Course-A",
  "Computer Applications",
  "Information Technology",
  "Artificial Intelligence",
];
const rank = (s) => (preferred.includes(s) ? preferred.indexOf(s) : 100);
const rows = [];
const clean = (s) => s.toLowerCase().replace(/\s+/g, " ").trim();
const schoolName = (s) =>
  s.startsWith("English ")
    ? "English"
    : s.startsWith("Hindi ")
      ? "Hindi"
      : s.startsWith("Telugu ")
        ? "Telugu"
        : s === "Social Science"
          ? "Social Studies"
          : s;
const add = ({ units, ...x }) => rows.push({ ...x, chapters: mappedChapters(units, x.reference), catalogue:true });
for (const board of boards) {
  for (const grade of [
    "Nursery",
    "LKG",
    "UKG",
    ...Array.from({ length: 12 }, (_, i) => String(i + 1)),
  ]) {
    const band = !Number(grade)
      ? "E"
      : grade <= 5
        ? "P"
        : grade <= 8
          ? "M"
          : grade <= 10
            ? "S"
            : "H";
    const senior = band === "H";
    const records = collections.schoolMappings.filter(m => m.board === board && m.grade === grade);
    const subjects = records.length ? records.map(m=>({...m,subject:m.title})) :
      schoolSubjects
        .filter(
          (s) => s.school.tags.includes(board) && s.school.bands[band]?.length,
        )
        .map((s) => ({ subject: s.name, group: "Grade-band suggestion" }));
    for (const entry of [...subjects].sort(
      (a, b) =>
        rank(a.subject) - rank(b.subject) || a.subject.localeCompare(b.subject),
    )) {
      const master = schoolSubjects.find(
        (s) => clean(s.name) === clean(schoolName(entry.subject)),
      );
      const base = {
        board,
        grade,
        segment: senior ? "Higher Secondary" : "School",
        term: senior ? String(+grade - 10) : "1",
        stage: senior
          ? "Intermediate"
          : band === "E"
            ? "Early years"
            : "School",
        institutionType: senior ? "Higher secondary school" : "School",
        subject: entry.subject,
        group: entry.group,
        reference: entry.url,
        subjectId: entry.subjectId || master?.id,
        units: entry.units,
        courseCode: entry.code || "",
        tags: entry.units ? entry.units.flatMap(u=>u.topics) : master?.school.bands[band] || [],
      };
      if (!senior) {
        add(base);
        continue;
      }
      const streams = ["All subjects"];
      if (
        /physics|chemistry|biology|math|computer|informatics|biotechnology/i.test(
          entry.subject,
        )
      )
        streams.push("Science");
      if (/account|business|economics|entrepreneur|math/i.test(entry.subject))
        streams.push("Commerce");
      if (
        /history|political|geography|psychology|sociology|economics|philosophy/i.test(
          entry.subject,
        )
      )
        streams.push("Humanities");
      if (
        /language/i.test(entry.group) ||
        /english|hindi|telugu/i.test(entry.subject)
      )
        streams.push("Science", "Commerce", "Humanities");
      if (entry.group === "Skill education") streams.push("Vocational");
      for (const stream of new Set(streams)) add({ ...base, stream });
    }
  }
}
for (const m of collections.courses) {
  const ctx = courseContext(m);
  add({
    ...ctx,
    branch: m.programme === "M.Tech" ? ctx.grade : m.branch,
    authority: m.university,
    board: "University",
    regulation: m.regulation,
    term: String(m.semester),
    subject: m.title,
    courseCode: m.code,
    subjectId: m.subjectId,
    mappingId: m.id,
    credits: m.credits,
    tags: m.topics,
    units: m.units,
    reference: sourceById.get(m.source).url + "#page=" + (m.detail || m.page),
    group: [m.regulation, m.mode, m.scope !== "Listed" ? m.scope : ""]
      .filter(Boolean)
      .join(" · "),
  });
}
for (const row of additions)
  if (!rows.some(x => x.authority === row.authority && x.branch === row.branch && x.regulation === row.regulation)) add({
    ...row,
    board: "University",
    stage: "Undergraduate",
    institutionType: "Engineering college",
  });
for (const [programme, items] of Object.entries(directory.degrees)) {
  for (const item of items)
    add({
      segment: "Degree",
      board: "University",
      authority: "IGNOU",
      institutionType: "University",
      grade: degreeNames[programme],
      term: String(item.semester).replace("Yearly", "Year"),
      subject: item.title,
      stage: programme === "MCOM" ? "Postgraduate" : "Undergraduate",
      courseCode: item.id,
      group: programme,
      reference: "https://www.ignou.ac.in/schools/programme/" + programme,
    });
}
export const directoryRows = rows;
function key(c) {
  if (c.mappingId) return c.mappingId;
  return [
    c.segment,
    c.board,
    c.authority,
    c.grade,
    c.stream,
    c.regulation,
    c.segment === "School" ? "" : c.term,
    c.subject,
    c.courseCode,
  ]
    .map((x) => clean(String(x || "")))
    .join("|");
}
export function directoryFor(db) {
  const known = new Set(db.courses.map(key));
  // Older school courses may predate the catalogue's board codes.
  const uncoded = new Set(db.courses
    .filter(c => c.segment === "School" && !c.courseCode && !c.mappingId)
    .map(key));
  return {
    ...db,
    courses: db.courses.concat(rows.filter(x => !known.has(key(x)) &&
      !(x.segment === "School" && x.courseCode && uncoded.has(key({...x, courseCode:""}))))),
  };
}
export function catalogueTopics(x) {
  return (x.tags || []).map((id) => topicById.get(id)).filter(Boolean);
}
export function createCourse(entry, institution) {
  const { catalogue, tags, group, ...fields } = entry;
  return {
    ...Object.fromEntries(
      Object.entries(fields).filter(([, v]) => v !== undefined),
    ),
    institution,
    bankId: crypto.randomUUID(),
    section: "",
    teacher: "",
    chapters: structuredClone(entry.chapters),
    questions: [],
    papers: [],
    sheets: [],
    lessons: [],
  };
}

export function curriculumUpdate(course) {
  if (course.catalogue || course.board !== "CBSE") return;
  const source = rows.find(r => r.board === course.board && r.grade === String(course.grade)
    && r.subject === course.subject && r.chapters[0]?.topicDetails);
  if (!source) return;
  const names = new Map(course.chapters.map(ch=>[clean(ch.name),ch]));
  const additions = [], extensions = [];
  for (const chapter of source.chapters) {
    if (!chapter.topicDetails) continue;
    const match = names.get(clean(chapter.name)) ||
      (course.grade == 10 && chapter.name === "Pair of Linear Equations in Two Variables" && names.get("linear equations"));
    if (!match) { additions.push(chapter); continue; }
    const titles = new Map((match.topics || "").split(",").map(t=>[clean(t),t.trim()]));
    const missing = chapter.topicDetails.filter(t=>!titles.has(clean(t.title)));
    const details = [...(match.topicDetails || [])];
    let changed = false;
    for (const detail of chapter.topicDetails) {
      const key = clean(detail.title);
      const index = details.findIndex(old=>clean(old.title)===key);
      const old = details[index];
      if (old?.subtopics?.length && old?.concepts?.length) continue;
      const next = {...detail,...old,title:titles.get(key)||detail.title};
      for (const field of ["subtopics","concepts"]) {
        if (!old?.[field]?.length) next[field]=detail[field];
      }
      if (index<0) details.push(next);
      else details[index]=next;
      changed = true;
    }
    if (missing.length || changed) extensions.push({match,chapter,missing,details});
  }
  if (!extensions.length && !additions.length) return;
  return {
    count:additions.length,
    apply(){
      course.chapters.push(...structuredClone(additions));
      course.reference ||= source.reference;
      for (const {match,chapter,missing,details} of extensions) {
        if(missing.length) match.topics = [match.topics,...missing.map(t=>t.title)].filter(Boolean).join(", ");
        match.topicDetails = structuredClone(details);
        match.sourceUrl ||= chapter.sourceUrl;
      }
    }
  };
}
