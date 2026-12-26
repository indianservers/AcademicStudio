import { connect, hash } from "./db.mjs";
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import assert from "node:assert/strict";

const db = connect();
const file = (name) => new URL(name, import.meta.url);
const index = readFileSync(file("chapter-index.csv"), "utf8");
const ids = [...index.matchAll(/location=([a-f0-9]{64})"/g)].map((m) => m[1]);
const items = new Map(),
  signatures = [new Set(), new Set()],
  questions = new Set();
assert.equal(ids.length, new Set(ids).size);
try {
  const [[{ total }]] = await db.query(
    "SELECT COUNT(*) total FROM locations l JOIN snapshots s ON l.id=s.location_id JOIN current_catalogue c USING(batch) WHERE l.kind IN ('chapter','starter-chapter')",
  );
  assert.equal(ids.length, total);
  for (let offset = 0; offset < ids.length; offset += 500) {
    const batch = ids.slice(offset, offset + 500);
    const [data] = await db.query(
      "SELECT l.id,l.scope,l.kind,a.resource,coalesce(a.edited,m.body) body,a.status FROM locations l JOIN attachments a ON a.location_id=l.id JOIN materials m ON m.id=a.material_id WHERE l.id IN (?) AND a.resource IN (0,21)",
      [batch],
    );
    assert.equal(data.length, batch.length * 2);
    for (const { id, scope, kind, resource, body, status } of data) {
      assert(["chapter", "starter-chapter"].includes(kind));
      const fields = JSON.parse(scope);
      const [subject, code, title] = fields.slice(-4);
      if (!items.has(id))
        items.set(id, [
          fields.slice(0, -4).join(" / "),
          subject,
          title,
          code || "",
          kind === "starter-chapter",
          null,
          null,
        ]);
      const item = items.get(id),
        i = resource === 0 ? 0 : 1;
      assert(
        body.length < 60000 &&
          body.length > 400 &&
          !/\[object Object\]|\bundefined\b|\bNaN\b/.test(body.replaceAll("Mathematical operations with NaN", "")),
        id + " " + body.slice(0, 130),
      );
      const content = body.slice(body.indexOf("\n\n") + 2);
      const key = hash(content.toLowerCase().replace(/\s+/g, " "));
      assert(!signatures[i].has(key), id + " repeated body");
      signatures[i].add(key);
      if (i === 1 && content.includes("Worked response: ")) {
        const q = content
          .split("Think aloud\nAsk: ")[1]
          .split("\nWorked response: ")[0]
          .toLowerCase()
          .replace(/\s+/g, " ");
        assert(!questions.has(q));
        questions.add(q);
        item[7] = true;
      }
      item[5 + i] = [status, content];
    }
  }
  const rows = ids.map((id) => {
    const [path, s, t, code, starter, p, g, worked] = items.get(id);
    return [
      path,
      s,
      t,
      code,
      starter,
      !!worked,
      id,
      gzipSync(JSON.stringify([p, g])).toString("base64"),
    ];
  });
  const html = readFileSync(file("reader.template.html"), "utf8").replace(
    "/*DATA*/[]",
    () => JSON.stringify(rows).replaceAll("<", "\\u003c"),
  );
  writeFileSync(file("Chapter Library.html"), html);
  console.log({
    titles: rows.length,
    plans: signatures[0].size,
    guides: signatures[1].size,
    worked: questions.size,
    starter: rows.filter((r) => r[4]).length,
  });
} finally {
  await db.end();
}
