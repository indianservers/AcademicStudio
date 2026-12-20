import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./demo.js";
import {
  move,
  verifyLock,
  windowFor,
  localAccess,
  handoff,
} from "./workflow.js";
import { assemble } from "./engine.js";
import { blocks, views, word } from "./documents.js";
test("return, revise, independent decision, integrity and release", async () => {
  const { c, e } = fixture();
  e.sets = assemble(c, e);
  const cloud = {
    user: { uid: "writer" },
    role: "Owner",
    checkAccess: async () => {},
    checkSeal: async () => {},
  };
  await move(c, e, cloud, "Submit");
  await move(c, e, cloud, "Return", "Review instructions");
  await move(c, e, cloud, "Revise");
  assert.equal(e.version, 2);
  e.config.instructions = "Check answers.";
  await move(c, e, cloud, "Submit");
  await assert.rejects(move(c, e, cloud, "Approve", "ok"));
  await move(
    c,
    e,
    { user: { uid: "reviewer" }, role: "Editor" },
    "Approve",
    "ok",
  );
  await move(c, e, cloud, "Lock");
  await verifyLock(c, e, cloud);
  await assert.rejects(verifyLock(c, e, { role: "Viewer" }));
  e.release = windowFor(e, cloud, "A", 0, Date.now() - 20, Date.now() + 20000);
  assert.ok(localAccess(e, "A"));
  assert.ok(!localAccess(e, "B"));
  assert.ok(!localAccess(e, "A", e.release.to));
  assert.equal(handoff(e).sets.length, 4);
  e.rows[0].take = 1;
  await assert.rejects(verifyLock(c, e, cloud));
});
test("student rendering excludes answers and marking metadata", async () => {
  const { c, e } = fixture();
  e.sets = assemble(c, e);
  e.sets[0][0].answer = "PRIVATE KEY";
  e.sets[0][0].rubric = [{ points: 2, label: "PRIVATE STEP" }];
  assert.ok(!JSON.stringify(blocks(e, 0, views[0])).includes("PRIVATE"));
  for (const v of views.slice(1))
    assert.match(JSON.stringify(blocks(e, 0, v)), /PRIVATE/);
  assert.ok((await word(e, 0, views[0])).size > 3000);
});
