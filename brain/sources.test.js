import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import {
  newSource,
  fingerprint,
  localEvidence,
  reviewUnits,
  summary,
} from "./sources.js";
import { publish } from "../ingest.js";
test("four original curricula retain provenance and block duplicate files in one course", async () => {
  const files = readdirSync("examples");
  assert.equal(files.length, 4);
  const sources = [];
  for (const filename of files) {
    const text = readFileSync("examples/" + filename, "utf8");
    const file = new File([text], filename);
    const hash = await fingerprint(file);
    const make = () =>
      newSource(
        { sources },
        {
          authorization: "Original",
          kind: "Syllabus",
          title: "",
          language: "English",
        },
        file,
        hash,
        {},
        filename,
      );
    const source = make();
    sources.push(source);
    assert.throws(make, /already exists/);
    const { pages, chunks } = await localEvidence(source, [
      { page: null, text },
    ]);
    source.units = reviewUnits(source, pages);
    source.status = "completed";
    source.chunkCount = chunks.length;
    assert.equal(publish(source, [], "2027-01-01").length, 2);
    assert.ok(chunks.some((t) => t.topics.length));
    assert.ok(
      chunks.every((t) => t.sourceId === source.id && t.pageStart === null),
    );
  }
  assert.equal(summary(sources).awaiting, 4);
});
test("rejects file type mismatches and missing authorization", async () => {
  await assert.rejects(fingerprint(new File(["random"], "paper.pdf")));
  assert.throws(
    () => newSource({}, {}, new File(["unit"], "unit.txt"), "abc", {}, "test"),
    /rights/,
  );
});
