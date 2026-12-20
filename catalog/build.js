import { DatabaseSync } from "node:sqlite";
import { writeFileSync } from "node:fs";
import draftRows from "./jntuh-draft.json" with { type: "json" };
import {
  collections,
  validate,
  topicById,
  offerings,
  bands,
  byTopic,
  schoolSubjects,
  extracted,
} from "./data.js";
validate();
const { subjects, topics, courses, sources } = collections;
const db = new DatabaseSync(":memory:");
db.exec(`
PRAGMA foreign_keys=ON;
CREATE TABLE subjects(id TEXT PRIMARY KEY, name TEXT UNIQUE NOT NULL COLLATE NOCASE);
CREATE TABLE aliases(name TEXT PRIMARY KEY COLLATE NOCASE,subject_id TEXT REFERENCES subjects);
CREATE TABLE topics(id TEXT PRIMARY KEY,name TEXT UNIQUE NOT NULL);
CREATE TABLE topic_aliases(alias TEXT PRIMARY KEY COLLATE NOCASE,topic_id TEXT REFERENCES topics);
CREATE TABLE schoolMappings(id TEXT PRIMARY KEY,subject_id TEXT REFERENCES subjects,board TEXT,grade INTEGER,title TEXT,code TEXT,year TEXT,source TEXT,units TEXT);
CREATE TABLE course_units(course_id TEXT REFERENCES courses,position INTEGER,name TEXT,topics TEXT,page INTEGER,PRIMARY KEY(course_id,position));
CREATE TABLE course_unit_details(course_id TEXT,position INTEGER,details TEXT NOT NULL,PRIMARY KEY(course_id,position),FOREIGN KEY(course_id,position) REFERENCES course_units(course_id,position));
CREATE TABLE school_tags(subject_id TEXT REFERENCES subjects,tag TEXT,PRIMARY KEY(subject_id,tag));
CREATE TABLE school_topics(subject_id TEXT,band TEXT,topic_id TEXT,PRIMARY KEY(subject_id,band,topic_id),FOREIGN KEY(subject_id,topic_id) REFERENCES subject_topics);
CREATE TABLE subject_topics(subject_id TEXT REFERENCES subjects,topic_id TEXT REFERENCES topics,status TEXT NOT NULL,PRIMARY KEY(subject_id,topic_id));
CREATE TABLE sources(id TEXT PRIMARY KEY, university TEXT,regulation TEXT,url TEXT,sha256 TEXT,checked TEXT);
CREATE TABLE courses(id TEXT PRIMARY KEY,subject_id TEXT REFERENCES subjects,source_id TEXT REFERENCES sources,programme TEXT,branch TEXT,semester INTEGER,code TEXT,title TEXT,credits REAL,mode TEXT,role TEXT,page INTEGER,detail_page INTEGER,scope TEXT);
CREATE TABLE course_topics(course_id TEXT REFERENCES courses,topic_id TEXT REFERENCES topics,PRIMARY KEY(course_id,topic_id));
CREATE INDEX course_subject ON courses(subject_id);
CREATE INDEX topic_subject ON subject_topics(topic_id);
CREATE INDEX board_subject ON school_tags(tag);
CREATE VIEW topic_master AS SELECT t.id,t.name,COUNT(*) subject_count,group_concat(s.name,' | ') subjects FROM topics t JOIN subject_topics st ON t.id=st.topic_id JOIN subjects s ON s.id=st.subject_id GROUP BY t.id;
CREATE INDEX course_branch ON courses(branch,semester);
CREATE VIEW university_courses AS SELECT subjects.name AS master_subject,sources.university,sources.regulation,courses.*,sources.url FROM courses JOIN subjects ON subjects.id=subject_id JOIN sources ON sources.id=source_id;
`);
function insert(table, rows) {
  const sql = db.prepare(
    "INSERT INTO " +
      table +
      " VALUES (" +
      rows[0].map(() => "?").join(",") +
      ")",
  );
  for (const row of rows) sql.run(...row);
}
insert(
  "subjects",
  subjects.map((s) => [s.id, s.name]),
);
insert(
  "aliases",
  subjects.flatMap((s) => s.aliases.map((a) => [a, s.id])),
);
insert(
  "topics",
  topics.map((t) => [t.id, t.name]),
);
insert(
  "subject_topics",
  subjects.flatMap((s) =>
    ["topics", "suggested"].flatMap((k) =>
      s[k].map((t) => [
        s.id,
        t,
        k !== "topics"
          ? "suggested"
          : s.curated?.includes(t)
            ? "curated"
            : "extracted",
      ]),
    ),
  ),
);
insert(
  "topic_aliases",
  topics.flatMap((t) => (t.aliases || []).map((a) => [a, t.id])),
);
insert(
  "school_tags",
  schoolSubjects.flatMap((s) => s.school.tags.map((tag) => [s.id, tag])),
);
insert(
  "school_topics",
  schoolSubjects.flatMap((s) =>
    Object.entries(s.school.bands).flatMap(([key, ids]) =>
      ids.map((id) => [s.id, bands[key], id]),
    ),
  ),
);
insert(
  "sources",
  sources.map((s) => [
    s.id,
    s.university,
    s.regulation,
    s.url,
    s.sha256,
    s.checked,
  ]),
);
insert(
  "courses",
  courses.map((c) => [
    c.id,
    c.subjectId,
    c.source,
    c.programme,
    c.branch,
    c.semester,
    c.code,
    c.title,
    c.credits,
    c.mode,
    c.role,
    c.page,
    c.detail,
    c.scope,
  ]),
);
insert(
  "course_topics",
  courses.flatMap((c) => c.topics.map((t) => [c.id, t])),
);
insert("schoolMappings",collections.schoolMappings.map(m => [m.id,m.subjectId,m.board,+m.grade,m.title,m.code,m.year,m.url,JSON.stringify(m.units)]));
insert("course_units",courses.flatMap(c => (c.units || []).map((u,i) => [c.id,i+1,u.name,JSON.stringify(u.topics),u.page || c.detail])));
insert("course_unit_details", courses.flatMap(c => (c.units || []).flatMap((u,i) =>
  u.topicDetails?.length ? [[c.id, i+1, JSON.stringify(u.topicDetails)]] : [])));
console.log(
  db
    .prepare(
      "SELECT university,regulation,count(distinct subject_id) subjects,count(*) courses FROM university_courses GROUP BY 1,2",
    )
    .all(),
);
console.log(db.prepare("PRAGMA integrity_check").get());
const path = "catalog/engineering.sqlite";
import { existsSync, renameSync, unlinkSync } from "node:fs";
const temp = path + ".new";
if (existsSync(temp)) unlinkSync(temp);
db.prepare("VACUUM INTO ?").run(temp);
db.close();
renameSync(temp, path);
function csv(file, rows) {
  const quoted = (v) => '"' + String(v ?? "").replace(/"/g, '""') + '"';
  writeFileSync(
    "catalog/" + file + ".csv",
    "\uFEFF" +
      rows.map((row) => row.map(quoted).join(",")).join("\r\n") +
      "\r\n",
  );
}
const labels = (ids) => ids.map((t) => topicById.get(t)).join(" | ");
// Count each mapping independently, including elective alternatives.
// A topic hit alone does not establish complete unit coverage.
const urls = new Map(sources.map(s => [s.id, s.url]));
const draftById = new Map(draftRows.map(row => [row.id, row]));
function structureLink(c) {
  return urls.get(c.structureSource || c.source) + "#page=" + (c.structurePage || c.page);
}
const limitedScopes = new Set(["Course outcomes only", "Project requirements", "Assessment requirements", "Activity categories", "Project options", "Course outline"]);
function reviewPriority(c) {
  if (/^JNTU[KH]$/.test(c.university) && /^(CSE|ECE|AI\s*&\s*DS)$/.test(c.branch)) return 0;
  if (c.programme === "B.Sc" && c.branch === "Computer Science") return 1;
  return /^JNTU[KH]$/.test(c.university) ? 2 : 3;
}
csv("pending-subjects", [
  ["University", "Programme", "Branch", "Regulation", "Semester", "Subject", "Code", "Role", "Course structure PDF", "Draft only", "Mapping ID"],
  ...courses.filter(c => !c.units?.length)
    .sort((a,b) => reviewPriority(a) - reviewPriority(b) ||
      a.university.localeCompare(b.university) || a.branch.localeCompare(b.branch) || a.semester - b.semester)
    .map(c => [c.university, c.programme, c.branch, c.regulation, c.semester, c.title, c.code,
      c.role, structureLink(c), draftById.get(c.id)?.url || "", c.id]),
]);
csv("syllabus-review", [
  ["Institution", "Regulation or year", "Programme", "Branch or class", "Semester", "Subject", "Code", "Role", "Evidence", "Sections", "Distinct topics", "Source", "Mapping ID", "Draft sections", "Draft PDF", "Course structure PDF", "Alternate detail title"],
  ...[...courses, ...collections.schoolMappings].map(m => {
    const units = m.units || [];
    const topics = new Set(units.flatMap(u => u.topics));
    const draft = draftById.get(m.id);
    const status = !units.length ? "No sections" : limitedScopes.has(m.scope) ? m.scope :
      units.every(u => /^(Syllabus concepts|Practical concepts|Syllabus · page)/.test(u.name))
        ? "Keywords only" : "Sections mapped";
    return [m.university || m.board, m.regulation || m.year, m.programme || "School",
      m.branch || m.grade, m.semester, m.title, m.code, m.role || m.group,
      status, units.length, topics.size,
      m.url || urls.get(m.source) + "#page=" + (m.detail || m.page), m.id,
      draft?.units.length || "", draft ? draft.url + "#page=" + draft.units[0].page : "",
      m.university ? structureLink(m) : "", m.detailTitle || ""];
  }),
]);
const semesters = Array.from({ length: 8 }, (_, i) => i + 1);
const coverage = new Map();
for (const c of courses) {
  const path = [c.university, c.programme, c.regulation, c.branch];
  const key = JSON.stringify(path);
  if (!coverage.has(key))
    coverage.set(key, [...path, ...semesters.map(() => 0)]);
  coverage.get(key)[3 + c.semester]++;
}
csv("curriculum-coverage", [
  [
    "University",
    "Programme",
    "Regulation",
    "Branch",
    ...semesters.map((n) => "Sem " + n + " mappings"),
  ],
  ...[...coverage.values()].sort((a, b) =>
    a.join(" ").localeCompare(b.join(" ")),
  ),
]);
csv("topic-master", [
  [
    "Topic ID",
    "Topic",
    "Aliases",
    "Subject count",
    "Subjects",
    "School subjects",
    "University subjects",
  ],
  ...topics.map((t) => {
    const linked = byTopic.get(t.id);
    return [
      t.id,
      t.name,
      (t.aliases || []).join(" | "),
      linked.length,
      linked.map((s) => s.name).join(" | "),
      linked
        .filter((s) =>
          Object.values(s.school?.bands || {}).some((ids) =>
            ids.includes(t.id),
          ),
        )
        .map((s) => s.name)
        .join(" | "),
      linked
        .filter(
          (s) =>
            offerings.get(s.id).length &&
            (!s.school || extracted(s).includes(t.id)),
        )
        .map((s) => s.name)
        .join(" | "),
    ];
  }),
]);
csv("school-mappings", [
  ["Subject ID","Board","Class","Subject","Code","Year","Group","Concepts","Source"],
  ...collections.schoolMappings.map(m => [m.subjectId,m.board,m.grade,m.title,m.code,m.year,m.group,labels([...new Set(m.units.flatMap(u=>u.topics))]),m.url]),
]);
csv("school-subjects", [
  [
    "Subject ID",
    "Subject",
    "Stage",
    "Topic tags",
    "Board and school tags (general relevance only)",
  ],
  ...schoolSubjects.flatMap((s) =>
    Object.entries(s.school.bands).map(([key, ids]) => [
      s.id,
      s.name,
      bands[key],
      labels(ids),
      s.school.tags.join(" | "),
    ]),
  ),
]);
csv("subject-master", [
  [
    "Subject ID",
    "Master subject",
    "Aliases",
    "Master topics",
    "Extracted topic tags",
    "Curated topic tags",
    "School tags",
    "Universities",
    "Programmes",
    "Branches",
    "Mappings",
  ],
  ...subjects.map((s) => [
    s.id,
    s.name,
    s.aliases.join(" | "),
    labels(s.topics),
    labels(extracted(s)),
    labels(s.curated || []),
    (s.school?.tags || []).join(" | "),
    ...["university", "programme"].map((key) =>
      [...new Set(offerings.get(s.id).map((c) => c[key]))].sort().join(" | "),
    ),
    [...new Set(offerings.get(s.id).map((c) => c.branch))].sort().join(" | "),
    offerings.get(s.id).length,
  ]),
]);
csv("university-mappings", [
  [
    "Subject ID",
    "University",
    "Regulation",
    "Programme",
    "Branch",
    "Semester",
    "Code",
    "Local title",
    "Credits",
    "Format",
    "Role",
    "Coverage",
    "Extracted topic tags",
    "Source",
    "Course structure PDF",
  ],
  ...courses.map((c) => [
    c.subjectId,
    c.university,
    c.regulation,
    c.programme,
    c.branch,
    c.semester,
    c.code,
    c.title,
    c.credits,
    c.mode,
    c.role,
    c.scope,
    c.topics.map((t) => topicById.get(t)).join(" | "),
    urls.get(c.source) + "#page=" + (c.detail || c.page),
    structureLink(c),
  ]),
]);
