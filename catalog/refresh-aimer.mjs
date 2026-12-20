// Refresh with node catalog/refresh-aimer.mjs. Only index public directory anchors.
import { chromium } from "@playwright/test";
import { writeFile } from "node:fs/promises";

const directories = [
  ["maths", "/sitemap", 500],
  ["physics", "/all-modules", 120],
  ["physics", "/", 150],
  ["chemistry", "/#/modules", 80],
  ["tools", "/", 12],
];
const pages = new Map();
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [site, path, min] of directories) {
    const page = await browser.newPage();
    const origin = "https://" + site + ".aimersociety.com";
    await page.goto(origin + path, {
      waitUntil: "domcontentloaded",
      timeout: 45000,
    });
    await page
      .locator("a")
      .nth(min)
      .waitFor({ state: "attached", timeout: 35000 });
    const anchors = await page
      .locator("a")
      .evaluateAll((nodes) => nodes.map((a) => [a.innerText, a.href]));
    await page.close();
    for (const [label, href] of anchors) {
      if (!href.startsWith("https://")) continue;
      const url = new URL(href);
      if (site === "tools") {
        const host = url.hostname.split(".")[0];
        if (
          url.href === "https://" + host + ".aimersociety.com/" &&
          /^(biology|ml|algorithms|digital|electronics-lab|iq-labs|statistics|analytics|dbms|os)$/.test(
            host,
          )
        )
          pages.set(href, [site, host, host]);
        continue;
      }
      const route = href.slice(origin.length + 1);
      if (url.origin !== origin || !route || pages.has(href)) continue;
      const lines = label
        .split("\n")
        .map((x) => x.trim())
        .filter(Boolean);
      let title = lines[0];
      if (site === "maths") {
        if (
          !/^(lessons|geometry|math|theorems|visual-proofs|formulas|trigonometry|syllabus-lab|math-lab)\/|^(algebra|number-systems|calculus|linear-algebra|matrices|differential-equations|complex-numbers|probability-statistics|combinatorics|set-theory|graph-theory)$/.test(
            route,
          ) ||
          /[?#]/.test(route)
        )
          continue;
        if (
          /^(applications|practice|algebra|geometry|concepts|graphs|formulas) interactive tool$/i.test(
            title,
          )
        )
          continue;
      }
      if (site === "physics") {
        if (
          !/^(experiments|measurement|mechanics|motion|optics|electricity|magnetism|electronics|thermodynamics|fluid-mechanics|modern-physics|topics|practicals|concept-studio)\/|^concepts\?concept=|^(quantum|astrophysics|particle-physics|string-theory|atmosphere)$/.test(
            route,
          )
        )
          continue;
        if (/^(practical|\d+$)/i.test(title)) title = lines[1];
      }
      if (site === "chemistry") {
        if (
          !route.startsWith("#/") ||
          !lines[1] ||
          /bookmark|settings|favorites|dashboard|progress|coverage-audit|drug-discovery|visuals\/pharma|learning-command/.test(
            route,
          )
        )
          continue;
        title = lines[1];
      }
      if (
        !title ||
        title.length > 105 ||
        /^(explore category|open studio|home|→)|cryptograph/i.test(title)
      )
        continue;
      pages.set(href, [site, route, title]);
    }
  }
} finally {
  await browser.close();
}
const rows = [...pages.values()];
for (const [site, , min] of directories) {
  const count = rows.filter((x) => x[0] === site).length;
  if (count < (site === "tools" ? 10 : min))
    throw Error("Incomplete directory " + site);
  console.log(site, count);
}
await writeFile(
  new URL("./aimer-pages.json", import.meta.url),
  "[\n" + rows.map((row) => JSON.stringify(row)).join(",\n") + "\n]\n",
);
