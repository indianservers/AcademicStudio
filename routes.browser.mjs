import { preview } from "vite";
import { chromium, expect } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";
import { subjects, metadata, pages, pagePath, subjectPath } from "./routes.js";
import assert from "node:assert/strict";
const server = await preview({ preview: { port: 4617, host: "127.0.0.1" } });
const origin = server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: "chrome" });
try {
  const xml = readFileSync("dist/sitemap.xml", "utf8");
  const included = new Set(
    [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) =>
      decodeURI(new URL(match[1]).pathname),
    ),
  );
  assert(included.has("/"));
  for (const [path, subject] of subjects) {
    assert.equal(subjectPath(subject), path);
    assert(existsSync("dist" + path + "index.html"), path);
    assert.equal(included.has(path), metadata(path).index, path);
  }
  console.log(subjects.size, "subject pages,", included.size, "sitemap URLs");
  for (const page of Object.keys(pages)) {
    const html = await (await fetch(new URL(pagePath(page), origin))).text();
    assert.match(html, /noindex,follow/);
  }
  const p = await browser.newPage({
    permissions: ["clipboard-read", "clipboard-write"],
  });
  p.setDefaultTimeout(8000);
  p.on("pageerror", (e) => console.error(e.message));
  await p.goto(origin);
  await expect(p.locator(".topicTitle")).toHaveText("Prime factors");
  assert.equal(p.url(), origin);
  await p.locator('[data-topic="0:1"]').click();
  const url = p.url();
  console.log(url);
  await p.locator('[data-action="sharePage"]:visible').click();
  assert.equal(await p.evaluate(() => navigator.clipboard.readText()), url);
  await p.reload();
  await expect(p.locator(".topicTitle")).toHaveText("HCF");
  await p.locator("aside [data-action='go:4']").first().click();
  await expect(p).toHaveURL(/question-bank\//);
  await p.goBack();
  await expect(p.locator(".topicTitle")).toHaveText("HCF");
  await p.goForward();
  await expect(p.locator(".bank")).toBeVisible();
  await p.goto(origin + "syllabus/cbse-class-10-science/");
  await expect(p.locator(".readySubject")).toContainText("Science");
  await p.locator("[data-pack-open]").click();
  await expect(p).toHaveURL(/pack=chapter/);
  await p.reload();
  await expect(p.locator(".tpTop")).toBeVisible();
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto(origin + "syllabus/cbse-class-10-mathematics/");
  await expect(
    p.locator('.readyHead [data-action="sharePage"]'),
  ).toBeInViewport();
  await p.goto(origin + "subjects/");
  await expect(p.locator("h1")).toHaveText("Subject directory");
  await p.locator("li a").first().click();
  await p.locator("li a").first().click();
  await expect(p.locator("[data-trail-subject]")).toHaveText(
    subjects.get(decodeURI(new URL(p.url()).pathname)).subject,
  );
  console.log("Route checks passed");
} finally {
  await browser.close();
  await server.close();
}
