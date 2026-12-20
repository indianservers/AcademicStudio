import test from "node:test";
import assert from "node:assert/strict";
import { directoryRows, catalogueTopics } from "./explorer-directory.js";
import { exampleFor } from "../curriculum-notes.js";
import { buildPack } from "../materials.js";
import { resources, resourceIds } from "../pack-model.js";

import { loadClass10 } from "../class10-library.js";

test("Every subject and mapped chapter provides all teaching pack formats", async (t) => {
  let mapped = 0,
    suggested = 0,
    subjectOnly = 0,
    checked = 0;
  for (const course of directoryRows) {
    const catalogue = await loadClass10(course);
    const suggestions = course.chapters.length ? [] : catalogueTopics(course);
    if (course.chapters.length) mapped++;
    else if (suggestions.length) suggested++;
    else subjectOnly++;
    const chapters = course.chapters.length
      ? course.chapters
      : [
          {
            name: suggestions.length ? "Suggested topics" : course.subject,
            topics: suggestions.join(","),
          },
        ];
    for (const ch of chapters) {
      const items = ch.topics
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean)
        .map((title) => {
          const detail = ch.topicDetails?.find((d) => d.title === title);
          const sample = exampleFor(course, ch.name, title);
          return {
            title,
            detail,
            sample,
            concepts: detail?.concepts || sample?.concepts || [],
          };
        });
      for (const selected of [null, ...items]) {
        const { pack } = resources(course, ch, items, selected, {}, catalogue);
        for (const index of resourceIds) {
          assert.ok(
            pack[index]?.trim() &&
              !pack[index].includes("[object Object]") &&
              !pack[index].includes("undefined"),
            course.subject + " / " + ch.name + " / " + index,
          );
        }
        checked++;
      }
    }
  }
  t.diagnostic(
    JSON.stringify({
      subjects: directoryRows.length,
      mapped,
      suggested,
      subjectOnly,
      checked,
    }),
  );
});

test("CBSE mapped chapters and their topics produce 15 nonempty resources with answer keys", (t) => {
  let chapters = 0,
    topics = 0,
    models = 0;
  for (const course of directoryRows.filter(
    (c) => c.board === "CBSE" && (!c.stream || c.stream === "All subjects"),
  )) {
    for (const ch of course.chapters.filter((c) => c.topicDetails?.length)) {
      const items = ch.topicDetails.map((detail) => ({
        detail,
        title: detail.title,
        concepts: detail.concepts,
        sample: exampleFor(course, ch.name, detail.title),
      }));
      for (const target of [null, ...items]) {
        const pack = buildPack(ch, items, target);
        assert.equal(pack.length, 15);
        assert.ok(
          pack.every((text) => text?.trim() && !text.includes("undefined")),
          ch.name,
        );
        assert.match(pack[1], /Teacher guide/);
        assert.match(pack[8], /Teacher guide/);
        if (target) {
          topics++;
          if (target.sample) models++;
          if (
            course.grade === "10" &&
            ["Mathematics", "Science"].includes(course.subject)
          ) {
            assert.ok(target.sample?.example, target.title);
            assert.ok(pack[7].includes(target.sample.example));
          }
        } else chapters++;
      }
    }
  }
  t.diagnostic(JSON.stringify({ chapters, topics, models }));
  assert.ok(chapters > 2600 && topics > 3800);
});
