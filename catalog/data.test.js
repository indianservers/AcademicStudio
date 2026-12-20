import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import {
  validate,
  collections,
  search,
  offerings,
  courseContext,
  mappedChapters,
} from "./data.js";
test("subject mappings cover each semester in the selected programme structures", () => {
  for (const [source, count] of [["ac",8],["ae",8],["annaa",8],["oub",6]]) {
    const rows=collections.courses.filter(c=>c.source==="syllabus-"+source);
    assert.deepEqual(new Set(rows.map(c=>c.semester)), new Set(Array.from({length:count},(_,i)=>i+1)));
    assert.ok(rows.some(c=>c.units?.length));
  }
});
test("class and board select distinct syllabus chapters for shared subjects", () => {
  const find=(grade)=> search({sector:"School",board:"CBSE",grade,q:"083"})[0].classes;
  assert.equal(find("11").length,1);
  assert.equal(find("12").length,1);
  assert.equal(find("11")[0].units[0].name,"Computer systems and organisation");
  const chapters=mappedChapters(find("12")[0].units);
  assert.equal(chapters[2].name,"Database management");
  assert.match(chapters[2].topics,/SQL/);
  const maths=collections.schoolMappings.find(m=>m.board==="AP State Board" && m.grade==="10" && m.title==="Mathematics");
  assert.equal(maths.units[0].page,14);
  assert.equal(maths.units[0].name,"Real numbers");
});
test("programme tags filter the same offering and carry over to the workspace", () => {
  const query = {
    university: "JNTUH",
    programme: "BBA",
    semester: "1",
    q: "25BBA101",
  };
  const [row] = search(query);
  assert.equal(row.s.name, "Principles and Practices of Management");
  assert.equal(row.matches.length, 1);
  assert.equal(courseContext(row.matches[0]).grade, "BBA Data Analytics");
  assert.equal(search({ ...query, university: "JNTUK" }).length, 0);
  assert.equal(search({ ...query, programme: "MBA" }).length, 0);
  for (const university of ["JNTUK", "JNTUH"]) {
    for (const programme of ["MBA", "MCA", "M.Tech"]) {
      const result = search({ university, programme });
      assert.ok(result.length);
      for (const { matches } of result)
        for (const m of matches) {
          assert.equal(m.programme, programme);
          assert.equal(m.university, university);
          assert.equal(courseContext(m).stage, "Postgraduate");
        }
    }
  }
});
test("pharmacy syllabus keywords are available to the pack", () => {
  const [row] = search({
    university: "JNTUH",
    programme: "B.Pharmacy",
    q: "BP101T",
    regulation: "R26",
  });
  assert.equal(row.matches[0].page, 1);
  assert.equal(row.matches[0].semester, 1);
  assert.ok(row.ids.length > 0);
  assert.ok(!row.s.structureOnly);
});
test("structure-only subjects can be found without invented topics", () => {
  const [row] = search({
    university: "JNTUH",
    programme: "B.Pharmacy",
    q: "BP701T",
    regulation: "R26",
  });
  assert.equal(row.matches[0].page, 4);
  assert.equal(row.matches[0].semester, 7);
  assert.equal(row.s.structureOnly, true);
  assert.deepEqual(row.ids, []);
});
test("unique masters, aliases and topic references", () => {
  validate();
  assert.equal(
    new Set(collections.subjects.map((s) => s.name)).size,
    collections.subjects.length,
  );
  for (const s of collections.subjects)
    assert.ok(s.topics.every((t) => !s.suggested.includes(t)));
});
test("one subject supports multiple campuses and distinct practical components", () => {
  const [item] = search({ q: "CS205ES", branch: "CSE", university: "JNTUH" });
  assert.equal(item.s.id, "data-structures");
  assert.equal(item.matches.find((c) => c.code === "CS205ES").semester, 2);
  const matches = offerings.get(item.s.id).filter((c) => c.branch === "CSE");
  assert.ok(matches.some((c) => c.mode === "Lab" && c.university === "JNTUK"));
  assert.ok(
    matches.some((c) => c.mode === "Course" && c.university === "JNTUH"),
  );
  assert.ok(search({ q: "stacks" }).some((t) => t.s.id === item.s.id));
});
test("regulations, branches, source pages and reused elective codes stay separate", () => {
  for (const university of ["JNTUH", "JNTUK", "ANU"])
    for (const branch of ["CSE", "ECE", "EEE"])
      assert.ok(search({ university, branch }).length);
  const a = collections.courses.filter(
    (m) =>
      m.code === "CS731PE" && m.branch === "CSE" && m.university === "JNTUH",
  );
  assert.equal(new Set(a.map((m) => m.subjectId)).size, 4);
  assert.ok(
    search({ university: "ANU", regulation: "R26", branch: "CSE" }).length,
  );
  for (const c of collections.courses)
    if (c.scope === "Structure only") assert.deepEqual(c.topics, []);
});
test("priority lab and project sections retain page-specific details", () => {
  const find = (source, detail) => collections.courses.find(c => c.source === source && c.detail === detail);
  for (const [key,page,count] of [["hcse",31,10],["h131",62,22],["kb",63,12],["syllabus-periyar",41,15],["syllabus-calicut",88,2]]) {
    const course = find(key,page);
    assert.equal(course.units.length,count);
    const chapters = mappedChapters(course.units,collections.sources.find(s=>s.id===key).url);
    assert.ok(chapters[0].sourceUrl.endsWith("#page="+page));
    for (const ch of chapters) {
      assert.equal(ch.topicDetails[0].title,ch.topics);
      assert.ok(ch.topicDetails[0].concepts.length);
    }
  }
  assert.equal(find("syllabus-periyar",41).units.at(-1).page,43);
  assert.ok(find("hcse",31).units[0].topicDetails[0].concepts.includes("Traversal"));
  const cs = collections.schoolMappings.find(m=>m.id==="cbse-12-computer-science");
  assert.ok(mappedChapters(cs.units)[2].sourceUrl.endsWith("#page=6"));
  const ap = collections.schoolMappings.find(m=>m.id==="ap-9-mathematics");
  assert.ok(ap.units[0].topicDetails[0].subtopics.some(t=>t.startsWith("1.2 ")));
});
test("SQLite export is consistent with application records", () => {
  const db = new DatabaseSync("catalog/engineering.sqlite", { readOnly: true });
  assert.equal(db.prepare("PRAGMA foreign_key_check").all().length, 0);
  for (const name of Object.keys(collections))
    assert.equal(
      db.prepare("SELECT COUNT(*) n FROM " + name).get().n,
      collections[name].length,
    );
  db.close();
});
import { matchTitle } from "./match.js";
test("future universities get existing IDs and review-only fuzzy suggestions", () => {
  assert.equal(matchTitle("DATA STRUCTURES LAB").subjectId, "data-structures");
  assert.equal(
    matchTitle("Matrices and Calculus").subjectId,
    "linear-algebra-and-calculus",
  );
  assert.equal(matchTitle("Data Structures and Custom Tools").subjectId, "");
  assert.equal(matchTitle("A previously unseen subject").subjectId, "");
});
import {
  byTopic,
  boards,
  bands,
  schoolSubjects,
  schoolTopics,
} from "./data.js";
test("master topic links work in both directions", () => {
  for (const s of collections.subjects) {
    if (s.structureOnly)
      assert.ok(offerings.get(s.id).length && !s.topics.length);
    else if (s.syllabusLinked) assert.ok(s.topics.length > 0, s.id);
    else if (!s.schoolMappings?.length) assert.ok(s.topics.length >= 5, s.id);
    assert.equal(new Set(s.topics).size, s.topics.length);
    for (const id of s.topics) assert.ok(byTopic.get(id).includes(s));
  }
  assert.equal(byTopic.size, collections.topics.length);
  assert.deepEqual(
    search({ q: "Boolean logic" }).map((x) => x.s.id),
    search({ topic: "boolean-algebra" }).map((x) => x.s.id),
  );
  for (const id of ["computer-science", "digital-logic-design"])
    assert.ok(byTopic.get("boolean-algebra").some((s) => s.id === id));
});
test("school tags and levels filter shared master subjects", () => {
  for (const board of boards) assert.ok(search({ board }).length, board);
  for (const band in bands) assert.ok(search({ band }).length);
  for (const [board, name] of [
    ["AP State Board", "Telugu"],
    ["Tamil Nadu State Board", "Tamil"],
    ["Cambridge", "Global Perspectives"],
    ["IB", "Theory of Knowledge"],
  ]) {
    assert.ok(
      search({ board }).some((x) => x.s.name === name),
      name,
    );
  }
  for (const s of schoolSubjects)
    for (const band in s.school.bands)
      assert.deepEqual(
        search({ band }).find((x) => x.s === s).ids,
        schoolTopics(s, band),
      );
});
