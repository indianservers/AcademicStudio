import { chromium, expect } from "@playwright/test";
import { connect } from "./db.mjs";
import { names, packs, assignedPack } from "./packs.mjs";
import { readFileSync } from "node:fs";
const db = connect();
const base = "http://127.0.0.1:4478";
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage();
p.setDefaultTimeout(7000);
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
try {
  const [[stats]] = await db.query(
    "select count(distinct a.location_id) locations,count(distinct a.material_id) documents,count(*) attachments, sum(status='pending') pending from attachments a join snapshots s on a.location_id=s.location_id join current_catalogue c on c.batch=s.batch",
  );
  console.log(stats);
  const [missing] = await db.query(
    "select l.scope from current_catalogue c join snapshots s on s.batch=c.batch join locations l on s.location_id=l.id left join attachments a on a.location_id=l.id and a.resource=7 where JSON_UNQUOTE(JSON_EXTRACT(l.scope,'$[1]'))='CBSE' AND JSON_UNQUOTE(JSON_EXTRACT(l.scope,'$[2]')) IN ('Class 6','Class 7','Class 8','Class 9','Class 10') AND l.kind in ('chapter','topic') AND a.location_id is null",
  );
  expect(missing).toEqual([]);
  const [complete] = await db.query(
    "SELECT s.location_id,GROUP_CONCAT(a.resource ORDER BY a.resource) ids FROM snapshots s JOIN current_catalogue c ON c.batch=s.batch JOIN attachments a ON a.location_id=s.location_id GROUP BY s.location_id HAVING COUNT(*)=19",
  );
  const manifest = readFileSync(
    new URL("./complete-packs.csv", import.meta.url),
    "utf8",
  );
  const listed = new Set(
    [...manifest.matchAll(/location=([0-9a-f]{64})/g)].map((m) => m[1]),
  );
  expect(complete.length).toEqual(listed.size);
  for (const record of complete) {
    if (
      !listed.has(record.location_id) ||
      record.ids !== Object.keys(names).join(",")
    )
      throw Error("Incomplete resource mapping " + record.location_id);
  }
  console.log(complete.length, "complete packs with all 19 IDs verified");
  const [authored] = await db.query(
    "SELECT l.scope, a.resource, m.id FROM current_catalogue c JOIN snapshots s ON s.batch=c.batch JOIN locations l ON l.id=s.location_id JOIN attachments a ON a.location_id=l.id JOIN materials m ON m.id=a.material_id WHERE m.origin LIKE 'Academic Studio · %'",
  );
  const [documents] = await db.query(
    "SELECT id,body FROM materials WHERE origin LIKE 'Academic Studio · %'",
  );
  const bodies = new Map(documents.map(({ id, body }) => [id, body]));
  const observed = new Set();
  for (const row of authored) {
    const key = assignedPack(row.scope);
    if (
      !packs.has(key) ||
      packs.get(key).get(row.resource) !== bodies.get(row.id)
    )
      throw Error("Mismatched material " + row.id + " at " + row.scope);
    observed.add(key);
  }
  expect(observed).toEqual(new Set(packs.keys()));
  console.log(
    observed.size,
    "authored packs verified against stored text and curriculum paths",
  );
  const prime = manifest
    .split(/\r?\n/)
    .find(
      (line) =>
        line.includes("CBSE") &&
        line.includes('"Real Numbers","Prime factorisation"'),
    );
  await p.goto(prime.match(/http[^"]+/)[0]);
  await expect(p.locator("nav button")).toHaveCount(19);
  await p.locator("#resource").selectOption("20");
  await expect(p.locator("nav button")).toHaveCount(1);
  await p.locator("nav button").filter({ hasText: "Exit assessment" }).click();
  await expect(p.locator("textarea")).toHaveValue(/180 at 4/);
  await p.locator("#approve").click();
  await expect(p.locator("#message")).toContainText("Confirm");
  await p.goto(base);
  await expect(p.locator(".materialGrid")).toContainText("No approved");
  await p.locator("[data-pack-open]").click();
  await expect(p.locator("[data-pack=complete]")).toBeDisabled();
  await expect(p.locator(".tpRow:not([hidden]) [data-view]")).toHaveCount(0);
  const [sample] = await db.query(
    "SELECT l.scope,a.resource,m.body FROM attachments a JOIN locations l ON l.id=a.location_id JOIN materials m ON m.id=a.material_id WHERE l.kind='starter-chapter' AND l.chapter='Real Numbers'",
  );
  expect(sample).toHaveLength(19);
  const approved = Object.fromEntries(
    sample.map((r) => [r.resource, { body: r.body, version: 1, local: true }]),
  );
  // Simulate the reviewer decision in this browser only. Never approve production drafts during testing.
  await p.route("**/mysql-library/approved", (route) =>
    route.fulfill({
      json: route
        .request()
        .postDataJSON()
        .scopes.map((scope) => (scope === sample[0].scope ? approved : {})),
    }),
  );
  await p.goto(base);
  await p.locator("[data-pack-open]").click();
  await expect(p.locator(".tpRow:not([hidden]) [data-view]")).toHaveCount(19);
  await p.locator("#packEdition").selectOption("Student");
  await expect(p.locator(".tpRow:not([hidden]) [data-view]")).toHaveCount(14);
  await p.locator('[data-view="5"]').click();
  await expect(p.locator(".tpPreview")).toContainText("Factor 96 and 144");
  await expect(p.locator(".tpPreview")).not.toContainText("Teacher guide");
  await expect(p.locator(".tpPreview")).not.toContainText("13,824");
  expect(errors).toEqual([]);
  console.log(
    "Review, pending exclusion, exact chapter match and approved preview passed.",
  );
} finally {
  await b.close();
  await db.end();
}
