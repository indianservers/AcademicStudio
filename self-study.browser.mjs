import { preview } from "vite";
import { chromium, expect } from "@playwright/test";
const server = await preview({ preview: { host: "127.0.0.1", port: 4619 } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const el = (s) => p.locator(s);
  const mode = async (key) => {
    await el('[data-study="' + key + '"]').click();
    await expect(el('[data-study="' + key + '"]')).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await expect(p).toHaveURL(new RegExp("study=" + key));
  };
  await p.goto(server.resolvedUrls.local[0]);
  await el('.cxPanel [data-topic="0:1"]').click();
  await expect(el(".studyModes button")).toHaveText([
    "Infographics",
    "Explanation",
    "Mind Map",
    "Flashcards",
  ]);
  await expect(el(".selfStudy + .readySearch")).toBeVisible();
  await mode("infographics");
  await expect(el(".studyTiles h4")).toHaveText(["HCF"]);
  await expect(el("#studyView [data-topic]")).toHaveCount(0);
  await mode("explanation");
  await expect(el(".studyRead")).toContainText("highest common factor");
  await mode("mind-map");
  await expect(p).toHaveURL(/topic=hcf/);
  await p.reload();
  await expect(el(".studyMap strong")).toHaveText("HCF");
  await expect(el(".studyMap")).toContainText("Common factors");
  await mode("flashcards");
  await el(".studyRecall summary").click();
  await expect(el(".studyRecall details p")).toContainText(
    "highest common factor",
  );
  await el(".studyRecall [data-card='1']").click();
  await expect(el(".studyRecall h4")).toHaveText("HCF");
  await el('.cxPanel [data-topic="0:2"]').click();
  await expect(el("#studyView")).toBeHidden();
  await mode("infographics");
  await expect(el(".studyTiles h4")).toHaveText(["LCM"]);
  await el(".cxPanel summary").first().click();
  await expect(el(".selfStudy")).toBeVisible();
  await mode("infographics");
  await expect(el(".studyTiles")).toContainText("2 × 3 = 6");
  await mode("explanation");
  await expect(el(".studyRead")).toContainText("prime");
  await mode("mind-map");
  await p.reload();
  await expect(el(".studyMap")).toContainText("Real Numbers");
  await el(".studyMap summary").first().click();
  await expect(el(".studyMap details").first()).not.toHaveAttribute("open", "");
  await mode("flashcards");
  await el(".studyRecall summary").click();
  await expect(el(".studyRecall details p")).toBeVisible();
  await el(".studyRecall [data-card='1']").click();
  await expect(el(".studyRecall h4")).toHaveText("HCF");
  await p.setViewportSize({ width: 390, height: 844 });
  for (const key of ["infographics", "explanation", "mind-map"]) {
    await mode(key);
    expect(
      await p.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(390);
  }
  await el(".studyMap [data-topic]").first().click();
  await expect(el('[aria-label="Topic self-study"]')).toBeVisible();
  await expect(el("#studyView")).toBeHidden();
  await mode("explanation");
  await expect(el(".studyHeading")).toContainText("Prime factors");
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await p.goBack();
  await p.goBack();
  await expect(el(".studyMap")).toBeVisible();
  await el(".browseChapters").click();
  await el(".cxPanel summary").nth(1).click();
  await expect(el(".topicTitle")).toHaveText("Polynomials");
  await expect(el("#studyView")).toBeHidden();
  await mode("infographics");
  await expect(el(".studyTiles")).not.toContainText("HCF");
  expect(errors).toEqual([]);
  console.log("Chapter and topic study checks passed");
} finally {
  await browser.close();
  await server.close();
}
