import test from "node:test";
import assert from "node:assert/strict";
import {
  directoryRows,
  catalogueTopics,
} from "./catalog/explorer-directory.js";
import {
  planContext,
  makePages,
  loadOptions,
  planText,
  editableSections,
} from "./lesson-document.js";
import { routineFor } from "./lesson-engine.js";
const school = directoryRows.filter((c) => c.segment === "School");
function context(c, ch) {
  const titles = ch
    ? ch.topics
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
    : catalogueTopics(c);
  const items = titles.map((title) => ({
    title,
    detail: ch?.topicDetails?.find((t) => t.title === title),
  }));
  return planContext({
    c,
    ch: ch || { name: "Suggested topics" },
    items,
    path: [{ value: c.board }, { value: c.grade }],
    cloud: { role: "Owner" },
  });
}
test("Every school subject has a routine and usable plans across all boards", (t) => {
  let count = 0,
    mapped = 0,
    suggested = 0;
  const methods = new Set(),
    keys = new Set();
  for (const c of school) {
    if (c.chapters.length) mapped++;
    else suggested++;
    for (const ch of c.chapters.length ? c.chapters : [null]) {
      const ctx = context(c, ch);
      const routine = routineFor(ctx);
      assert.notEqual(routine[0], "Guided inquiry", ctx.curriculum);
      assert.ok(routine.every((v) => typeof v === "string" && v.length));
      methods.add(routine[0]);
      keys.add(ctx.key);
      if (!ch) assert.ok(ctx.topics.length);
      for (const span of ["Daily", "Weekly", "Chapter"]) {
        const opts = {
          ...loadOptions(ctx),
          span,
          keys: true,
          references: true,
        };
        const pages = makePages(ctx, opts);
        const text = planText(pages, ctx, opts);
        assert.doesNotMatch(text, /\b(undefined|NaN)\b/);
        if (ctx.suggested) {
          assert.ok(text.includes("Verify with " + ctx.board));
          if (span === "Daily") assert.equal(pages[0].title, ctx.topics[0]);
        }
        const sessions = pages.filter((p) => p.rows);
        assert.equal(
          sessions.length,
          span === "Daily" ? 1 : span === "Weekly" ? 5 : opts.periods,
        );
        for (const p of sessions)
          assert.equal(
            p.rows.reduce((n, r) => n + parseInt(r[0]), 0),
            40,
          );
        count++;
      }
    }
  }
  assert.ok(mapped && suggested && school.length > 3000);
  t.diagnostic(
    JSON.stringify({
      courses: school.length,
      boards: new Set(school.map((c) => c.board)).size,
      subjects: new Set(school.map((c) => c.subject)).size,
      methods: methods.size,
      mapped,
      suggested,
      count,
      keys: keys.size,
    }),
  );
});
test("Teacher topics stay separate from suggestion edits", () => {
  const c = school.find(
    (c) => c.board === "IB" && c.grade === "6" && c.subject === "Mathematics",
  );
  const ctx = context(c);
  const opts = loadOptions(ctx);
  opts.edits[editableSections(makePages(ctx, opts)[0])[0].id] = [
    "Edited original",
  ];
  const custom = { ...opts, syllabusTopics: "Ratio tables\nEquivalent ratios" };
  const pages = makePages(ctx, custom);
  assert.equal(pages[0].title, "Ratio tables");
  assert.doesNotMatch(planText(pages, ctx, custom), /Edited original/);
  assert.ok(
    makePages(ctx, {
      ...custom,
      span: "Chapter",
      periods: 2,
    })[2].title.includes("Equivalent ratios"),
  );
  assert.equal(makePages(ctx, opts)[0].objectives[0], "Edited original");
});
test("Weekly suggestions stop at the teaching-day limit and match the lesson activity", () => {
  const c = school.find(
    (c) => c.board === "IB" && c.grade === "6" && c.subject === "English",
  );
  const ctx = context(c);
  const opts = loadOptions(ctx);
  const week = makePages(ctx, { ...opts, span: "Weekly", weekly: 2 });
  assert.deepEqual(
    week.filter((p) => p.rows).map((p) => p.title),
    ["Day 1 · Reading comprehension", "Day 2 · Grammar"],
  );
  const custom = { ...opts, syllabusTopics: "Grammar" };
  assert.equal(routineFor(ctx, custom)[0], "Language patterns");
  assert.ok(makePages(ctx, custom)[0].rows[2][2][0].includes("Swap one word"));
});
