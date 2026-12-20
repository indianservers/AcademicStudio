import test from "node:test";
import assert from "node:assert/strict";
import {
  instances,
  sanitize,
  paperRows,
  exportRows,
  readFile,
  exportFile,
} from "./exchange.js";
test("seeded instances are reproducible, distinct, constrained and independently solved", () => {
  for (const kind of [
    "Mean",
    "Percentage",
    "Simple interest",
    "Linear equation",
  ]) {
    const set = instances(32, 10, 12, kind);
    assert.deepEqual(set, instances(32, 10, 12, kind));
    assert.equal(new Set(set.map((q) => q.text)).size, 10);
    assert.ok(set.every((q) => q.answer && q.solution));
  }
  assert.throws(() => instances(2, 1, 0));
});
test("previous papers retain page references, imports strip approvals and exports separate teacher answers", async () => {
  const [q] = sanitize(
    paperRows([{ page: 2, text: "1. Find x [2]\n2. Define a prime." }]),
  );
  assert.equal(q.sourcePage, 2);
  assert.equal(q.marks, 2);
  q.approved = true;
  q.answer = "SECRET";
  assert.equal(sanitize([q])[0].approved, undefined);
  assert.ok(!JSON.stringify(exportRows([q])).includes("SECRET"));
  for (const type of ["XLSX", "CSV", "JSON"]) {
    const [copy] = await readFile(
      new File([await exportFile([q], type, true)], "test." + type),
    );
    assert.equal(copy.answer, "SECRET");
  }
});
