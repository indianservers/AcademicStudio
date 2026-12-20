import { chromium, expect } from "@playwright/test";
import JSZip from "jszip";
import { readFile } from "node:fs/promises";

const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(6000);
  const question = "1. Factorise 126.";
  const answer = "126 = 2 × 3² × 7";
  const rows = {
    1: { body: question + "\nTeacher guide\n" + answer, version: 3 },
    3: { body: question + "\n## Answer key:\n" + answer, version: 2 },
    4: { body: question + "\nTeacher guide\n1. " + answer, version: 3 },
    11: { body: question + "\n" + answer, version: 1 },
  };
  await page.route(/\/cloud\.js(\?|$)/, (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: 'export const connect=()=>({user:{uid:"demo"},role:"Owner",owner:"demo",read:()=>null})',
    }),
  );
  await page.route(/\/publication\.js(\?|$)/, (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: "export const published=async()=>(" + JSON.stringify(rows) + ")",
    }),
  );
  await page.goto(process.env.STUDIO_URL || "http://localhost:4467");
  await page.locator("[data-pack-open]").click();
  await expect(page.locator(".tpRow:has(#tp7) [data-origin]")).toHaveText(
    "Published · v3",
  );
  for (const keys of [true, false]) {
    await page.locator("#tpKeys").setChecked(keys);
    await expect(page.locator(".tpRow:has(#tp7) [data-length]")).toHaveText(
      "1 question",
    );
    for (const i of [4, 5, 7]) {
      await page.locator('[data-view="' + i + '"]').click();
      await expect(page.locator(".tpPreview")).toContainText(question);
      expect(
        (await page.locator(".tpPreview").innerText()).includes(answer),
      ).toBe(keys);
      await page.keyboard.press("Escape");
    }
    await page.locator("#tpAll").uncheck();
    await page.locator("#tp7").check();
    const event = page.waitForEvent("download");
    await page.locator("[data-pack=download]").click();
    const zip = await JSZip.loadAsync(
      await readFile(await (await event).path()),
    );
    const word = await JSZip.loadAsync(
      await Object.values(zip.files)[0].async("nodebuffer"),
    );
    const text = await word.file("word/document.xml").async("string");
    expect(text).toContain(question);
    expect(text.includes(answer)).toBe(keys);
  }
  await page.locator('[data-view="6"]').click();
  await expect(page.locator(".tpDialog")).toContainText("Practice template");
  await expect(page.locator(".tpDialog")).not.toContainText(answer);
  await page.keyboard.press("Escape");
  await page.locator("#tp6").check();
  const dialog = page.waitForEvent("dialog");
  const action = page.locator("[data-pack=download]").click();
  const warning = await dialog;
  const message = warning.message();
  await warning.dismiss();
  await action;
  expect(message).toContain("different questions");
  console.log(
    "Published question consistency, answer removal, counts, DOCX exports and legacy fallback passed",
  );
} finally {
  await browser.close();
}
