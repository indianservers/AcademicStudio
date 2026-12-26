import { chapterWriter } from "./chapter-lessons.mjs";
import { buildTasks } from "./build-tasks.mjs";
import { connect, hash } from "./db.mjs";
import { packs, assignedPack, names } from "./packs.mjs";
import {
  directoryRows,
  catalogueTopics,
} from "../catalog/explorer-directory.js";
import { scopeFor } from "../materials.js";
import { exampleFor } from "../curriculum-notes.js";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";
const rows = (file) =>
  readFileSync(new URL(file + ".txt", import.meta.url), "utf8")
    .trim()
    .split(/\r?\n/)
    .map((l) => l.split("|"));
const young = new Map(
  rows("young").flatMap(([ts, q, a]) =>
    ts.split("~").map((t) => [t.toLowerCase(), [q, a]]),
  ),
);
const youngSubjects = new Set([
  "Early Literacy",
  "Early Numeracy",
  "English",
  "Music",
  "My World",
  "Physical Education",
  "Value Education",
  "Dance",
  "Visual Arts",
  "Rhymes and Storytelling",
  "Social and Emotional Learning",
  "Motor Development",
  "Mathematics",
  "Environmental Studies",
  "Art Education",
  "Life Skills",
]);
const cases = new Map(),
  texts = new Map(),
  core = new Map(),
  extra = new Map(),
  concepts = new Map();
for (const f of ["language", "skills", "applied"])
  for (const [titles, q, a] of rows("../catalog/class10-" + f))
    for (const t of titles.split("~")) cases.set(t, [[q, a]]);
for (const f of ["english", "social"])
  for (const [, , q, a, r, b, title] of rows("../catalog/class10-" + f))
    texts.set(title, [
      [q, a],
      [r, b],
    ]);
for (const [ch, t, , , q, a, r, b] of rows("../catalog/class10-readers"))
  texts.set(ch + "|" + t, [
    [q, a],
    [r, b],
  ]);
const ninth = new Map(cases),
  checks = new Map();
for (const f of ["skills", "checks", "extension"])
  for (const [titles, q, a] of rows("../catalog/class9-" + f))
    for (const title of titles.split("~"))
      (f === "skills" ? ninth : checks).set(title, [[q, a]]);
for (const f of [
  "maths",
  "science",
  "english",
  "social",
  "vocational",
  "readers",
])
  for (const [titles, , , q, a, r, b] of rows("../catalog/class9-" + f))
    for (const title of titles.split("~"))
      ninth.set(title, [
        [q, a],
        [r, b],
      ]);
for (const file of ["ncert-practice", "ncert-science-practice"])
  for (const [t, , q, a] of rows("../catalog/" + file)) core.set(t, [q, a]);
for (const [s, t, q, a] of rows("investigations"))
  extra.set(s + "|" + t, [q, a]);
for (const [subjects, titles, q, a] of [
  ...rows("concepts"),
  ...rows("engineering"),
])
  for (const t of titles.split("~")) {
    const k = t.toLowerCase();
    if (!concepts.has(k)) concepts.set(k, []);
    concepts.get(k).push({ subjects: subjects.toLowerCase().split("~"), q, a });
  }
const paths = {
  School: ["Schools", "board", "class"],
  "Higher Secondary": ["Higher Secondary", "board", "stream", "year"],
  Engineering: ["Engineering", "university", "regulation", "branch", "term"],
  Degree: ["Degree Colleges", "university", "programme", "term"],
};
function path(c) {
  const values = {
    ...c,
    class: /^\d+$/.test(c.grade) ? "Class " + c.grade : c.grade,
    stream: c.stream || (!/^\d+$/.test(c.grade) && c.grade),
    year: c.year || c.term,
    university:
      c.authority || c.university || (c.board !== "University" && c.board),
    branch: c.branch || c.grade?.replace(/^b\.?\s*tech\.?\s+/i, ""),
    programme: c.programme || c.grade,
  };
  return paths[c.segment].map((p, i) => ({
    value: i ? String(values[p] || "Not specified") : p,
  }));
}
const schoolCases = new Map();
const homework = new Map(
  ["6", "7", "8"]
    .filter((grade) =>
      existsSync(
        new URL(
          "../catalog/class" + grade + "-investigations.txt",
          import.meta.url,
        ),
      ),
    )
    .flatMap((grade) =>
      rows("../catalog/class" + grade + "-investigations").map(
        ([code, method, prompt, answer]) => {
          assert(method && prompt && answer, code);
          return [
            code,
            method + "\n\n" + prompt + "\n\nTeacher guide\n" + answer,
          ];
        },
      ),
    ),
);
for (const grade of ["6", "7", "8"])
  for (const [file, subject] of [
    ["maths", "Mathematics"],
    ["science", "Science"],
    ["english", "English"],
    ["social", "Social Science"],
    ["hindi", "Hindi"],
    ["sanskrit", "Sanskrit"],
    ["urdu", "Urdu"],
    ["arts", "Arts"],
    ["physical", "Physical Education and Well Being"],
    ["vocational", "Vocational Education"],
  ]) {
    const source = "../catalog/class" + grade + "-" + file;
    if (!existsSync(new URL(source + ".txt", import.meta.url))) continue;
    const course = directoryRows.find(
      (c) =>
        c.board === "CBSE" &&
        String(c.grade) === grade &&
        c.subject === subject,
    );
    if (!course) continue;
    const paths = course.chapters.flatMap((ch) =>
      ch.topics.split(",").map((t) => [ch.name, t.trim()]),
    );
    const examples = rows(source);
    if (
      grade === "6" &&
      file === "social" &&
      examples[0][2] === "Social inquiry" &&
      paths[0]?.[1] === "Maps"
    )
      examples.shift();
    if (grade === "8" && file === "sanskrit" && paths.length > examples.length)
      examples.push(...rows("../catalog/class8-appendices"));
    if (grade === "7" && file === "maths" && paths[12]?.[1] === "Graphs")
      examples[12] = [
        examples[12][0],
        "",
        "Graphs",
        "A line graph shows the points (1,8), (2,12), (3,10) and (4,18) for visitors on four days. Between which consecutive days did attendance increase most?",
        "Read the vertical changes as +4, −2 and +8 visitors. The largest rise was from day 3 to day 4.",
        "The vertical scale changes from two visitors per square to four. Does the increase in visitors change?",
        "No. The rise of eight visitors now occupies two squares instead of four. The axis labels preserve the values.",
      ];
    if (grade === "6" && examples.length !== paths.length) {
      console.warn(
        "Not mapped, section count differs",
        grade,
        subject,
        examples.length,
        paths.length,
      );
      continue;
    }
    if (grade === "7" && examples.length !== paths.length) continue;
    assert.equal(examples.length, paths.length, subject);
    for (const [
      index,
      [code, , topic, q, a, question, answer],
    ] of examples.entries()) {
      assert(q && a && question && answer, topic);
      if (grade === "6" && topic !== paths[index][1]) {
        console.warn(
          "Not mapped, topic differs",
          grade,
          subject,
          topic,
          paths[index][1],
        );
        continue;
      }
      if (grade === "7" && topic !== paths[index][1]) continue;
      assert.equal(topic, paths[index][1], subject + " " + index);
      schoolCases.set([grade, subject, ...paths[index]].join("|"), {
        code,
        q,
        a,
        question,
        answer,
      });
    }
  }
const db = connect();
const documents = new Map(),
  links = new Map(),
  locations = new Map();
const groups = new Set(),
  topics = new Set();
const inventory = new Map(directoryRows.map((c) => [c, new Set()]));
const cbse = (c) => c.board === "CBSE" && String(c.grade) === "10";
const activities = new Map(
  rows("activities").map(([chapter, title, body]) => [
    chapter,
    title + "\n\n" + body,
  ]),
);
const subjectCases = new Map(
  rows("subject-cases").flatMap(([names, q, a]) =>
    names.split("~").map((n) => [n.toLowerCase(), q + "\n\n" + a]),
  ),
);
let matched = 0,
  newChecks = 0;
function locate(c, ch, t, kind) {
  const scope = scopeFor(c, path(c), ch, t ? { title: t } : null),
    id = hash(scope);
  locations.set(id, [
    id,
    scope,
    c.subject,
    ch.name,
    t,
    kind,
    c.reference || null,
  ]);
  inventory.get(c)?.add(id);
  return id;
}
function attach(id, kind, body, origin) {
  assert(
    body.trim() &&
      !/\[object Object\]|^undefined$|Reconstruct the question|\{\{/.test(body),
    body,
  );
  const key = hash(kind + "|" + body);
  documents.set(key, [key, kind, body, origin]);
  const k = id + "|" + kind;
  if (links.has(k)) assert.equal(links.get(k)[2], key, k);
  links.set(k, [id, kind, key]);
}
const writer = chapterWriter();
function teach(id, c, h, samples) {
  const pair = writer.make(id, c, h, locations.get(id)[1], samples);
  if (!pair) return;
  attach(id, 0, pair[0], "Chapter lesson � teaching plan");
  attach(id, 21, pair[1], "Chapter lesson � teaching guide");
}
for (const c of directoryRows) {
  const suggested = c.chapters.length ? [] : catalogueTopics(c);
  const chapters = c.chapters.length
    ? c.chapters
    : [{ name: suggested.length ? "Suggested topics" : c.subject }];
  for (const ch of chapters) {
    const id = locate(
      c,
      ch,
      null,
      c.chapters.length
        ? "chapter"
        : suggested.length
          ? "suggested"
          : "subject",
    );
    if (
      !c.chapters.length &&
      !suggested.length &&
      subjectCases.has(c.subject.toLowerCase())
    ) {
      attach(
        id,
        7,
        subjectCases.get(c.subject.toLowerCase()),
        "Subject case study · no mapped chapter",
      );
      groups.add(c);
    }
    if (cbse(c) && ["Mathematics", "Science"].includes(c.subject)) {
      assert(activities.has(ch.name), ch.name);
      attach(
        id,
        9,
        activities.get(ch.name),
        "Original classroom investigation",
      );
    }
    const examples = [];
    const parts = new Map();
    const chapterWork = new Set();
    const titles = c.chapters.length
      ? ch.topics
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
      : suggested;
    for (const t of titles) {
      const tid = locate(c, ch, t, c.chapters.length ? "topic" : "suggestion");
      const put = (i, text, origin) => {
        attach(tid, i, text, origin);
        if (!parts.has(i)) parts.set(i, new Map());
        parts.get(i).set(t, { text, origin });
      };
      const s = c.subject;
      const local = cbse(c);
      const special = local && ["Mathematics", "Science"].includes(s);
      let pairs = [];
      const schoolCase =
        c.board === "CBSE" &&
        schoolCases.get([c.grade, s, ch.name, t].join("|"));
      if (schoolCase) {
        if (homework.has(schoolCase.code))
          chapterWork.add(homework.get(schoolCase.code));
        pairs = [[schoolCase.q, schoolCase.a]];
        put(
          20,
          schoolCase.question + "\n\nTeacher guide\n" + schoolCase.answer,
          "Academic Studio Class " + c.grade + " exit assessment",
        );
      } else if (special) {
        const sample = exampleFor(c, ch.name, t);
        assert(sample && core.has(t) && extra.has(s + "|" + t), t);
        put(
          6,
          [sample.definition, sample.explanation, sample.example].join("\n\n"),
          "Academic Studio subject notes",
        );
        pairs = [core.get(t)];
        const [q, a] = extra.get(s + "|" + t);
        put(20, q + "\n\nTeacher guide\n" + a, "Original exit assessment");
        newChecks++;
      } else if (c.board === "CBSE" && String(c.grade) === "9") {
        const worked = ninth.get(s + "::" + t) ?? ninth.get(t);
        const check = worked?.[1] ?? checks.get(t)?.[0];
        assert(worked && check && check.every(Boolean), s + " / " + t);
        pairs = [worked[0]];
        put(
          20,
          check[0] + "\n\nTeacher guide\n" + check[1],
          "Academic Studio Class 9 exit assessment",
        );
      } else if (local) {
        const literary =
          s === "English - Language and Literature" &&
          /First Flight|Footprints/.test(ch.name);
        pairs = literary
          ? texts.get(t)
          : s === "Social Science"
            ? texts.get(ch.name)
            : (texts.get(ch.name + "|" + t) ?? cases.get(t));
        assert(pairs?.length, s + " / " + t);
      } else if (
        c.segment === "School" &&
        ["Nursery", "LKG", "UKG", "1", "2", "3", "4", "5"].includes(
          String(c.grade),
        ) &&
        youngSubjects.has(s) &&
        young.has(t.toLowerCase())
      ) {
        pairs = [young.get(t.toLowerCase())];
      } else {
        const match = concepts
          .get(t.toLowerCase())
          ?.find((x) =>
            x.subjects.some(
              (str) =>
                s.toLowerCase() === str ||
                (str.length > 5 &&
                  s.toLowerCase().includes(str) &&
                  ![
                    "biology",
                    "science",
                    "english",
                    "chemistry",
                    "economics",
                    "mathematics",
                    "history",
                  ].includes(str)),
            ),
          );
        if (match) pairs = [[match.q, match.a]];
      }
      if (!pairs.length) continue;
      for (const [q, a] of pairs) assert(q && a);
      examples.push(...pairs);
      put(
        7,
        pairs.map(([q, a]) => q + "\n\n" + a).join("\n\n"),
        "Academic Studio worked examples",
      );
      matched++;
      groups.add(c);
      topics.add(tid);
    }
    if (c.chapters.length) teach(id, c, ch, examples);
    if (chapterWork.size === 1)
      attach(
        id,
        11,
        [...chapterWork][0],
        "Academic Studio chapter investigation",
      );
    for (const [i, items] of parts) {
      if (items.size !== titles.length) continue;
      const all = [...items];
      const body =
        i === 20
          ? all
              .map(
                ([t, v], j) =>
                  j + 1 + ". " + v.text.split("\n\nTeacher guide\n")[0],
              )
              .join("\n\n") +
            "\n\nTeacher guide\n" +
            all
              .map(
                ([t, v], j) =>
                  j + 1 + ". " + v.text.split("\n\nTeacher guide\n")[1],
              )
              .join("\n\n")
          : all.map(([t, v]) => t + "\n" + v.text).join("\n\n");
      attach(id, i, body, all[0][1].origin);
    }
  }
}
assert.equal(newChecks, extra.size);
// The starter workspace predates the catalogue subject codes and uses older topic names.
const demo = {
  ...directoryRows.find((c) => cbse(c) && c.subject === "Mathematics"),
  courseCode: "",
};
const legacy = rows("../catalog/ncert-extensions");
legacy.splice(9, 0, [
  "Quadratic Equations",
  "Roots",
  "",
  ...core.get("Roots"),
  ...extra.get("Mathematics|Roots"),
]);
for (const name of new Set(legacy.map((r) => r[0]))) {
  const ch = { name },
    cid = locate(demo, ch, null, "starter-chapter");
  const items = legacy.filter((r) => r[0] === name);
  teach(
    cid,
    demo,
    { name, topics: items.map((r) => r[1]).join(", ") },
    items.map((r) => r.slice(3, 5)),
  );
  for (const [, title, , q, a, r, b] of items) {
    const tid = locate(demo, ch, title, "starter-topic");
    attach(tid, 7, q + "\n\n" + a, "Academic Studio worked examples");
    attach(
      tid,
      20,
      r + "\n\nTeacher guide\n" + b,
      "Academic Studio exit assessment",
    );
  }
  attach(
    cid,
    7,
    items.map(([, t, , q, a]) => t + "\n" + q + "\n\n" + a).join("\n\n"),
    "Academic Studio worked examples",
  );
  attach(
    cid,
    20,
    items.map((row, j) => j + 1 + ". " + row[5]).join("\n\n") +
      "\n\nTeacher guide\n" +
      items.map((row, j) => j + 1 + ". " + row[6]).join("\n\n"),
    "Academic Studio exit assessment",
  );
  attach(
    cid,
    9,
    activities.get(
      name === "Linear Equations"
        ? "Pair of Linear Equations in Two Variables"
        : name,
    ),
    "Original classroom investigation",
  );
}
const assigned = new Map();
for (const [id, [, scope]] of locations) {
  const key = assignedPack(scope);
  if (!packs.has(key)) continue;
  assigned.set(key, (assigned.get(key) || 0) + 1);
  for (const [i, body] of packs.get(key)) {
    if (!links.has(id + "|" + i))
      attach(id, i, body, "Academic Studio · " + key + " · " + names[i]);
  }
}
console.log(Object.fromEntries(assigned));
console.log({
  locations: locations.size,
  distinctBodies: documents.size,
  attachments: links.size,
  subjectEntries: groups.size,
  topics: topics.size,
  newChecks,
});
try {
  await db.query(
    "CREATE TABLE IF NOT EXISTS locations(id CHAR(64) CHARACTER SET ascii PRIMARY KEY, scope TEXT NOT NULL, subject TEXT NOT NULL, chapter TEXT NOT NULL, topic TEXT, kind VARCHAR(20), source_url TEXT)",
  );
  await db.query(
    "CREATE TABLE IF NOT EXISTS materials(id CHAR(64) CHARACTER SET ascii PRIMARY KEY, resource INT NOT NULL, body MEDIUMTEXT NOT NULL, origin VARCHAR(128) NOT NULL)",
  );
  await db.query(
    "CREATE TABLE IF NOT EXISTS attachments(location_id CHAR(64) CHARACTER SET ascii, resource INT, material_id CHAR(64) CHARACTER SET ascii NOT NULL, status ENUM('pending','approved','correction') DEFAULT 'pending', revision INT DEFAULT 0, edited MEDIUMTEXT, reviewed_at DATETIME, PRIMARY KEY(location_id,resource), FOREIGN KEY(location_id) REFERENCES locations(id), FOREIGN KEY(material_id) REFERENCES materials(id), INDEX(status))",
  );
  for (const [table, columns, data] of [
    ["locations", "id,scope,subject,chapter,topic,kind,source_url", locations],
    ["materials", "id,resource,body,origin", documents],
    ["attachments", "location_id,resource,material_id", links],
  ]) {
    const list = [...data.values()];
    const first = columns.split(",")[0];
    for (let j = 0; j < list.length; j += 1000)
      await db.query(
        "INSERT INTO " +
          table +
          " (" +
          columns +
          ") VALUES ? AS incoming ON DUPLICATE KEY UPDATE " +
          (table === "attachments"
            ? "material_id=IF(attachments.revision=0 AND attachments.status='pending',incoming.material_id,attachments.material_id)"
            : first + "=" + table + "." + first),
        [list.slice(j, j + 1000)],
      );
    console.log(
      table,
      (await db.query("SELECT COUNT(*) n FROM " + table))[0][0].n,
    );
  }
  await db.query(
    "CREATE TABLE IF NOT EXISTS snapshots (batch CHAR(64) CHARACTER SET ascii, location_id CHAR(64) CHARACTER SET ascii, PRIMARY KEY(batch,location_id))",
  );
  await db.query(
    "CREATE TABLE IF NOT EXISTS current_catalogue (id INT PRIMARY KEY,batch CHAR(64) CHARACTER SET ascii)",
  );
  const ids = [...locations.keys()].sort();
  const batch = hash(ids.join(""));
  for (let j = 0; j < ids.length; j += 2000)
    await db.query(
      "INSERT INTO snapshots VALUES ? ON DUPLICATE KEY UPDATE batch=batch",
      [ids.slice(j, j + 2000).map((id) => [batch, id])],
    );
  await db.execute(
    "INSERT INTO current_catalogue VALUES (1,?) ON DUPLICATE KEY UPDATE batch=?",
    [batch, batch],
  );
  const [coverage] = await db.query(
    "SELECT a.location_id,COUNT(*) n,GROUP_CONCAT(a.resource) ids FROM current_catalogue c JOIN snapshots s ON c.batch=s.batch JOIN attachments a ON a.location_id=s.location_id GROUP BY a.location_id",
  );
  const totals = new Map(coverage.map((r) => [r.location_id, r.n]));
  const complete = [
    ["Curriculum path", "Subject", "Chapter", "Topic", "Review link"],
  ];
  for (const [id, n] of totals) {
    if (n !== 19) continue;
    const [, scope, subject, chapter, topic] = locations.get(id);
    complete.push([
      JSON.parse(scope).slice(0, -4).join(" / "),
      subject,
      chapter,
      topic ?? "",
      "http://127.0.0.1:4478/mysql-library/?location=" + id,
    ]);
  }
  writeFileSync(
    new URL("./complete-packs.csv", import.meta.url),
    "\uFEFF" +
      complete
        .map((row) =>
          row.map((x) => '"' + x.replaceAll('"', '""') + '"').join(","),
        )
        .join("\r\n"),
  );
  const idsByLocation = new Map(
    coverage.map((r) => [r.location_id, r.ids.split(",").map(Number)]),
  );
  const report = [
    [
      "Curriculum path",
      "Subject",
      "Code",
      "Scope",
      "Locations",
      "Locations with material",
      "Locations missing material",
      "Resource placements",
      "Complete 19-resource packs",
      ...Object.values(names),
    ],
  ];
  for (const [c, keys] of inventory) {
    const counts = [...keys].map((k) => totals.get(k) || 0);
    const n = counts.filter(Boolean).length;
    report.push([
      path(c)
        .map((x) => x.value)
        .join(" / "),
      c.subject,
      c.courseCode || "",
      c.chapters.length
        ? "Mapped"
        : catalogueTopics(c).length
          ? "Suggested"
          : "Subject only",
      keys.size,
      n,
      keys.size - n,
      counts.reduce((a, b) => a + b, 0),
      counts.filter((n) => n === 19).length,
      ...Object.keys(names).map(
        (i) =>
          [...keys].filter((id) => idsByLocation.get(id)?.includes(+i)).length,
      ),
    ]);
  }
  writeFileSync(
    new URL("./coverage.csv", import.meta.url),
    "\uFEFF" +
      report
        .map((r) =>
          r.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(","),
        )
        .join("\r\n"),
  );
  function saveIndex(file, rows) {
    writeFileSync(
      new URL(file, import.meta.url),
      "\uFEFF" +
        rows
          .map((row) =>
            row
              .map((v) => '"' + String(v).replaceAll('"', '""') + '"')
              .join(","),
          )
          .join("\r\n"),
    );
  }
  buildTasks(writer.rows);
  saveIndex("./chapter-index.csv", [
    ["Curriculum", "Subject", "Code", "Chapter", "Topics", "Support", "Review"],
    ...writer.rows,
  ]);
  saveIndex("./missing-chapters.csv", [
    report[0].slice(0, 4),
    ...report
      .slice(1)
      .filter((r) => r[3] !== "Mapped")
      .map((r) => r.slice(0, 4)),
  ]);
  console.log({
    entries: report.length - 1,
    withMaterial: report.filter((r) => r[5] > 0).length,
    fullPacks: complete.length - 1,
  });
} finally {
  await db.end();
}
