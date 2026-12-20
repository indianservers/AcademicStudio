import test from "node:test";
import assert from "node:assert/strict";
import { aimerLinks, missingRoutes } from "./aimer.js";
import pages from "./aimer-pages.json" with { type: "json" };
import { directoryRows } from "./explorer-directory.js";
function links(subject, chapter, topic, grade = "10") {
  return aimerLinks(
    { subject, grade },
    { name: chapter },
    [],
    topic ? { title: topic } : null,
  );
}
test("AIMER directory targets and curated routes", () => {
  assert.deepEqual(missingRoutes, []);
  for (const [site, path, title] of pages) {
    assert.ok(["physics", "chemistry", "maths", "tools"].includes(site));
    assert.ok(title.trim());
    assert.ok(site !== "tools" || /^[a-z-]+$/.test(path));
    assert.ok(!path.includes("://"));
  }
});
test("Direct lessons stay in their own topic and grade", () => {
  const results = links("Mathematics", "Real Numbers", "Prime factors");
  assert.match(results[0].url, /factor-trees$/);
  assert.ok(!results.some((r) => r.url.includes("irrational")));
  assert.ok(
    links("Mathematics", "Real Numbers", "Irrational numbers").some((r) =>
      r.url.includes("irrational"),
    ),
  );
  assert.equal(
    links("Science", "Electricity", "Energy")[0].path,
    "experiments/electric-power",
  );
  assert.equal(
    links("Science", "Chemical Reactions and Equations", "Equations")[0].path,
    "#/balancer",
  );
  assert.equal(
    links("Computer Applications", "Database management", "SQL")[0].url,
    "https://dbms.aimersociety.com/",
  );
  assert.equal(
    links("Science", "Journey Inside the Atom", null, "9")[0].site,
    "chemistry",
  );
  assert.equal(
    links("Science", "Life Processes", "Nutrition").some(
      (r) => r.site === "physics",
    ),
    false,
  );
  assert.deepEqual(links("English", "Light", "Reflection"), []);
  assert.ok(
    links("Mathematics", "Fractions", null, "6").every(
      (r) => !r.grade || r.grade === 6,
    ),
  );
});
test("Chapter and topic coverage of CBSE Class 10 Mathematics and Science", () => {
  for (const subject of ["Mathematics", "Science"]) {
    const c = directoryRows.find(
      (c) => c.board === "CBSE" && c.grade === "10" && c.subject === subject,
    );
    for (const ch of c.chapters) {
      const items = ch.topics.split(",").map((t) => ({ title: t.trim() }));
      const rows = aimerLinks(c, ch, items);
      assert.ok(rows.length, ch.name);
      assert.equal(rows.length, new Set(rows.map((r) => r.url)).size);
      for (const item of items) {
        const urls = aimerLinks(c, ch, items, item);
        assert.ok(
          urls.every(
            (r) =>
              r.url.startsWith("https://") &&
              new URL(r.url).hostname.endsWith(".aimersociety.com"),
          ),
        );
      }
    }
  }
});
