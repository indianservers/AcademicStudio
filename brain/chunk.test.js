import test from "node:test";
import assert from "node:assert/strict";
import { chunkPages } from "./chunk.js";
const meta = {
  sourceId: "book",
  version: 1,
  owner: "school",
  scope: "Science",
  language: "en",
  createdAt: "2026-02-01",
};
test("tracks section and explicit associations, preserving page boundaries", async () => {
  const parts = await chunkPages(
    [
      {
        page: 4,
        text: "Chapter II: Energy\nTopics: Motion, Work\nConcept: Force\nDefinition: work is energy transferred.",
      },
      { page: 5, text: "W = F × d\n| F | d |\n| 2 | 4 |\n# Exercise\nTry it." },
    ],
    meta,
  );
  assert.deepEqual(
    parts.map((x) => x.kind),
    [
      "heading",
      "topics",
      "concept",
      "definition",
      "equation",
      "table",
      "heading",
      "paragraph",
    ],
  );
  assert.equal(parts[4].section, "Chapter II: Energy");
  assert.equal(parts[4].pageEnd, 5);
  assert.deepEqual(parts[4].topics, ["Motion", "Work"]);
  assert.deepEqual(parts[4].concepts, ["Force"]);
  assert.deepEqual(parts.at(-1).topics, []);
  assert.equal(parts[4].embeddingModelVersion, null);
  assert.equal(parts[4].verificationStatus, "pending");
});
test("keeps unknown pages null and bounds overlap to one block", async () => {
  const parts = await chunkPages(
    [{ page: null, text: "one two three four five six\n\nseven eight" }],
    meta,
    { maxTokens: 4, overlap: 2 },
  );
  assert.deepEqual(
    parts.map((p) => p.text),
    ["one two three four", "three four five six", "seven eight"],
  );
  assert.ok(parts.every((p) => p.pageStart === null && p.tokenCount <= 4));
  await assert.rejects(chunkPages([], meta, { maxTokens: 4, overlap: 4 }));
  await assert.rejects(chunkPages([{ page: 0, text: "oops" }], meta));
});
test("stable identity, isolated version and owner, repeated evidence retained", async () => {
  const get = (patch = {}) =>
    chunkPages([{ page: 1, text: "same\n\nsame" }], { ...meta, ...patch });
  const [a, b] = await get();
  assert.equal(a.hash, b.hash);
  assert.notEqual(a.id, b.id);
  assert.equal(a.id, (await get())[0].id);
  for (const patch of [
    { version: 2 },
    { owner: "another" },
    { scope: "Physics" },
  ]) {
    const [other] = await get(patch);
    assert.notEqual(a.id, other.id);
    assert.equal(a.hash, other.hash);
  }
});
