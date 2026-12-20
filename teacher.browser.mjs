import { chromium, expect } from "@playwright/test";
import JSZip from "jszip";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();
page.setDefaultTimeout(5500);
const errors = [];
page.on("pageerror", (e) => {
  errors.push(e.message);
  console.log(e.message);
});
const click = (name) =>
  page.getByRole("button", { name, exact: true }).first().click();
try {
  await page.goto(process.env.STUDIO_URL || "http://localhost:4467");
  await click("Assessments (3)");
  await expect(page.locator(".materialGrid article")).toHaveCount(3);
  await click("All resources (15)");
  await click("Prime factors");
  await expect(page.locator(".materialGrid article")).toHaveCount(15);

  await click("Favourite Teaching Plan");
  await click("Saved Resources");
  await expect(page.locator(".materialGrid article")).toHaveCount(1);
  await click("Preview");
  await click("Customize");
  await page.selectOption("select[name=duration]", "50");
  await click("Apply changes");
  await expect(page.locator(".lpSheet")).toContainText(/50 minutes/);
  const pdf = page.waitForEvent("download", { timeout: 20000 });
  await click("Download PDF");
  expect(
    (await readFile(await (await pdf).path())).subarray(0, 4).toString(),
  ).toBe("%PDF");
  for (const [button, file] of [
    ["Download Word", "word/document.xml"],
    ["Download PowerPoint", "ppt/slides/slide1.xml"],
  ]) {
    const event = page.waitForEvent("download", { timeout: 15000 });
    if (button === "Download Word")
      await page.locator(".lpViewer [value=docx]").check();
    else await click("Customize");
    await click(button);
    const download = await event;
    const archive = await JSZip.loadAsync(
      await readFile(await download.path()),
    );
    expect(await archive.file(file).async("string")).toContain("50 minutes");
  }
  await click("Back to resources");
  await click("HCF");
  await click("Preview");
  await expect(page.locator(".lpSheet")).toContainText(/HCF/);
  await click("Back to resources");
  await click("Whole chapter");
  await expect(page.locator("h1")).toHaveText("Your teaching workspace");
  await expect(page.locator(".readyPath")).toContainText("Real Numbers");
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await click("Account menu");
  await click("Administration");
  await expect(page.locator(".cxTabs")).toBeVisible();
  expect(errors).toEqual([]);
} finally {
  await browser.close();
}
