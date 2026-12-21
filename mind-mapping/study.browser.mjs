import { preview } from "vite";
import { chromium, expect } from "@playwright/test";
const server = await preview({ preview: { host: "127.0.0.1", port: 4643 } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 920 },
  });
  const errors = [];
  page.setDefaultTimeout(7000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", async (d) => {
    errors.push(d.message());
    await d.dismiss();
  });
  const el = (s) => page.locator(s);
  const canvas = el(".curriculumCanvas");
  const title = canvas.locator(".central strong");
  const openEditor = async (name) => {
    await el("[data-edit-map]").click();
    await expect(el(".mm .mm-title input")).toHaveValue(name);
    await expect(el(".mm .mm-world")).toContainText(name);
    await el('.mm [data-do="exit"]').click();
    await expect(el(".mm")).toHaveCount(0);
  };
  const origin = server.resolvedUrls.local[0];
  await page.goto(origin);
  await el("[data-subject-map]").click();
  await expect(title).toHaveText("Mathematics");
  await expect(canvas).toContainText("Polynomials");
  await expect(page).toHaveURL(/study=subject-map/);
  await page.reload();
  await expect(title).toHaveText("Mathematics");
  await canvas
    .locator('.mm-node[aria-label="Real Numbers"] [data-fold]')
    .click();
  await expect(canvas).toContainText("Prime factors");
  await openEditor("Mathematics");
  await el(".cxPanel summary").first().click();
  await el('[data-study="mind-map"]').click();
  await expect(title).toHaveText("Real Numbers");
  await expect(canvas).toContainText("HCF");
  await expect(canvas).not.toContainText("Polynomials");
  await openEditor("Real Numbers");
  await el('.cxPanel [data-topic="0:1"]').click();
  await el('[data-study="mind-map"]').click();
  await expect(title).toHaveText("HCF");
  await expect(canvas).toContainText("Common factors");
  await openEditor("HCF");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(origin + "syllabus/cbse-class-10-science/?study=subject-map");
  await expect(title).toHaveText("Science");
  await expect(el("[data-edit-map]")).toContainText("Add subject");
  const percent = await el(".mm-percent").textContent();
  await canvas.locator('[data-zoom="1.25"]').click();
  await expect(el(".mm-percent")).not.toHaveText(percent);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  expect(errors).toEqual([]);
  console.log(
    "Subject, chapter, topic, editor and mobile canvas checks passed",
  );
} finally {
  await browser.close();
  await server.close();
}
