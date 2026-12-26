import { writeFileSync } from "node:fs";
import { hash } from "./db.mjs";
import assert from "node:assert/strict";

// Only public curriculum labels and the baseline example flag leave the review library.
export function buildTasks(rows) {
  const groups = new Map(),
    ids = new Set();
  for (const [path, subject, code, title, topics, support, link] of rows) {
    const parts = path.split(" / ");
    const scope = JSON.stringify([...parts, subject, code, title, null]);
    const id = hash(scope);
    assert.equal(id, link.split("location=")[1], path + " " + title);
    assert(!ids.has(id.slice(0, 20)));
    ids.add(id.slice(0, 20));
    const key = JSON.stringify([...parts, subject, code]);
    if (!groups.has(key)) groups.set(key, [JSON.parse(key), []]);
    groups
      .get(key)[1]
      .push([
        title,
        topics,
        support === "Requires course example" ? 1 : 0,
        id.slice(0, 20),
      ]);
  }
  writeFileSync(
    new URL("../functions/chapter-tasks.json", import.meta.url),
    JSON.stringify([...groups.values()]),
  );
  console.log(ids.size, "chapter tasks");
}
