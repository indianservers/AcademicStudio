import { test } from "node:test";
import assert from "node:assert/strict";
import { batch, plan } from "./generation.js";
test("source generation requires approval, links drafts and reuses published questions", async () => {
  const t = { chapter: "Climate", topic: "Rain" };
  const c = {
    chapters: [{ name: "Climate", topics: "Rain" }],
    questions: [],
    knowledge: [
      {
        ...t,
        id: "k",
        definition: "Falling water",
        owner: "local",
        references: [],
      },
    ],
  };
  const conf = {
    type: "Short answer",
    amount: 1,
    marks: 2,
    level: "Easy",
    mode: "Source extract",
  };
  await assert.rejects(batch(c, t, conf, {}), /Approve knowledge/);
  c.knowledge[0].approved = true;
  const [q] = await batch(c, t, conf, {});
  assert.equal(q.approved, false);
  assert.equal(q.knowledgeId, "k");
  assert.equal((await batch(c, t, conf, {})).length, 0);
  q.approved = true;
  q.status = "Published";
  assert.equal(plan(c, t, conf.type, 1, {}).count, 0);
});
