import test from "node:test";
import assert from "node:assert/strict";
import books from "./ap-textbooks.json" with { type: "json" };
import { collections, mappedChapters, search } from "./data.js";

test("AP textbook chapters keep the edition, PDF and page on import", () => {
  const records = collections.schoolMappings.filter(m => m.board === "AP State Board");
  const urls = new Set(books.map(b => b.url));
  for (const m of records) {
    assert.ok(m.units.length, m.id);
    for (const u of m.units) {
      assert.ok(urls.has(u.sourceUrl) && u.page > 0, m.id);
    }
  }
  for (let grade=1; grade<=10; grade++) {
    const m = records.find(r => +r.grade === grade && r.title === "Mathematics");
    assert.deepEqual(new Set(m.units.map(u => u.semester)), new Set([1,2]));
    const chapters = mappedChapters(m.units);
    assert.notEqual(chapters[0].sourceUrl.split("#")[0], chapters.at(-1).sourceUrl.split("#")[0]);
  }
  assert.equal(records.find(r => r.grade === "10" && r.title === "Political Science").year,"2025–26");
});

test("regional scripts match the selected board and class", () => {
  for (const [grade,q,title] of [["10","ప్రత్యక్ష దైవాలు","Telugu"],["6","तितली","Hindi"],["9","انشائیہ","Urdu"]]) {
    const rows = search({board:"AP State Board", grade, q});
    assert.deepEqual(rows.map(x=>x.classes[0].title),[title]);
  }
});

test("JNTU electives preserve separate regulation and structure evidence", () => {
  const matches = collections.courses.filter(c => c.branch === "AI & DS" &&
    c.university === "JNTUK" && c.regulation === "R23" && c.title === "Agentic AI");
  assert.equal(matches.length, 1);
  assert.equal(matches[0].structureSource, "doc-k36");
  assert.equal(matches[0].source, "kaids");
  assert.equal(matches[0].units.length, 5);
  for (const branch of ["CSE","ECE","AI & DS"]) {
    const rows = collections.courses.filter(c => c.university === "JNTUH" &&
      c.regulation === "R22" && c.branch === branch);
    assert.equal(new Set(rows.map(c=>c.semester)).size, 8);
    assert.ok(rows.some(c => c.role.startsWith("Professional elective") && c.units?.length));
  }
});
