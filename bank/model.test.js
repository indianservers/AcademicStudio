import test from "node:test";
import assert from "node:assert/strict";
import { migrate, partition, hydrate, student } from "./model.js";
test("legacy migration is stable, secrets stay in staff records, missing records fail closed", () => {
  const db = migrate({
    courses: [
      {
        questions: [{ approved: true, text: "Example", answer: "Private" }],
        sheets: [{ sets: [[{ answer: "Private" }]] }],
        papers: [],
      },
    ],
  });
  const id = db.courses[0].questions[0].id;
  assert.equal(migrate(db).courses[0].questions[0].id, id);
  const { staff, body } = partition(JSON.stringify(db));
  assert.ok(!body.includes("Private"));
  assert.ok(
    !JSON.stringify(student(db.courses[0].questions[0])).includes("Private"),
  );
  assert.deepEqual(JSON.parse(hydrate(body, staff)), db);
  staff.delete([...staff.keys()][0]);
  assert.throws(() => hydrate(body, staff));
});
