import test from "node:test";
import assert from "node:assert/strict";
import {
  directoryRows as rows,
  createCourse,
  directoryFor,
} from "./explorer-directory.js";
test("School catalogue has classes, senior streams and distinct Class X subjects", () => {
  const cbse = rows.filter((x) => x.board === "CBSE");
  for (const grade of [
    "Nursery",
    "LKG",
    "UKG",
    ...Array.from({ length: 12 }, (_, i) => String(i + 1)),
  ])
    assert.ok(cbse.some((x) => x.grade === grade));
  const ten = cbse.filter((x) => x.grade === "10");
  assert.equal(new Set(ten.map((x) => x.subject)).size, ten.length);
  for (const subject of [
    "Mathematics",
    "Science",
    "Social Science",
    "Hindi Course-A",
    "Computer Applications",
    "Artificial Intelligence",
  ])
    assert.ok(
      ten.some(
        (x) =>
          x.subject === subject &&
          x.reference.startsWith("https://cbseacademic.nic.in/"),
      ),
    );
});
test("University directory offers traceable courses across programmes", () => {
  const college = rows.filter((x) => x.authority);
  assert.ok(new Set(college.map((x) => x.authority)).size > 10);
  assert.ok(
    new Set(college.filter((x) => x.segment === "Degree").map((x) => x.grade))
      .size > 10,
  );
  assert.ok(
    college.every(
      (x) => x.reference.startsWith("https://") && x.subject && x.term,
    ),
  );
});
test("Opening one subject preserves the catalogue and prevents duplicate cards", () => {
  const entry = rows.find(
    (x) => x.subject === "Science" && x.grade === "10" && x.board === "CBSE",
  );
  const c = createCourse(entry, "Sample");
  c.chapters[0].done = 1;
  assert.equal(entry.chapters[0].done, 0);
  assert.ok(!directoryFor({ courses: [c] }).courses.includes(entry));
  assert.ok(!c.catalogue);
});
