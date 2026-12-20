import test from "node:test";
import assert from "node:assert/strict";
import { directoryRows } from "./catalog/explorer-directory.js";
import {
  planContext,
  loadOptions,
  makePages,
  planText,
} from "./lesson-document.js";
import { schedule } from "./lesson-engine.js";
const pilot = [
  "Mathematics",
  "Science",
  "English - Language and Literature",
  "Social Science",
  "Hindi Course-A",
  "Computer Applications",
];
function lesson(subject) {
  const c = directoryRows.find(
    (r) => r.board === "CBSE" && r.grade === "10" && r.subject === subject,
  );
  return c.chapters.map((ch) => ({
    c,
    ch,
    items: ch.topics.split(",").map((t) => ({ title: t.trim() })),
    path: [{ value: c.board }, { value: c.grade }],
    cloud: { role: "Owner" },
  }));
}
for (const subject of pilot)
  test(subject + " · all pilot chapters", () => {
    const chapters = lesson(subject);
    assert.ok(chapters.length);
    for (const input of chapters) {
      const ctx = planContext(input);
      for (const [span, duration] of [
        ["Daily", 20],
        ["Weekly", 45],
        ["Chapter", 180],
      ]) {
        const opts = {
          ...loadOptions(ctx),
          span,
          duration,
          periods: 7,
          weekly: 3,
          keys: true,
          references: true,
          life: false,
          method: "Direct instruction",
        };
        const pages = makePages(ctx, opts);
        const sessions = pages.filter((p) => p.rows);
        assert.equal(
          sessions.length,
          span === "Daily" ? 1 : span === "Weekly" ? 3 : 7,
        );
        for (const session of sessions)
          assert.equal(
            session.rows.reduce((sum, row) => sum + parseInt(row[0]), 0),
            duration,
          );
        const text = planText(pages, ctx, opts);
        assert.doesNotMatch(text, /undefined|NaN/);
        if (span !== "Daily")
          for (const topic of ctx.topics)
            assert.ok(
              schedule(ctx, opts).some((row) => row.focus.includes(topic)),
            );
      }
    }
  });
test("Chapter scope from a single topic and optional published answers", () => {
  const input = lesson("Mathematics")[0];
  const ctx = planContext({
    ...input,
    target: input.items[0],
    published: { version: 2, body: "Prompt\n## Answer key:\nHidden solution" },
  });
  const opts = { ...loadOptions(ctx), span: "Chapter", periods: 5 };
  const pages = makePages(ctx, opts);
  assert.ok(
    pages.some((p) => p.rows && p.title.includes(input.items.at(-1).title)),
  );
  assert.doesNotMatch(planText(pages, ctx, opts), /Hidden solution/);
  assert.match(
    planText(makePages(ctx, { ...opts, keys: true }), ctx, opts),
    /Hidden solution/,
  );
});
