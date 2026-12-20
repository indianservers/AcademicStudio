import { chromium, expect } from "@playwright/test";
import Zip from "jszip";
import { presets } from "./pack-model.js";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch({ channel: "chrome" });
const p = await browser.newPage({ viewport: { width: 1672, height: 941 } });
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.setDefaultTimeout(6000);
const click = (name) => p.getByRole("button", { name, exact: true }).click();
const select = (name, label) =>
  p
    .locator('.cxSteps select[aria-label="' + name + '"]')
    .selectOption({ label });
const download = async (name) => {
  const event = p.waitForEvent("download", { timeout: 30000 });
  await click(name);
  const file = await event;
  return readFile(await file.path());
};
try {
  await p.goto(process.env.STUDIO_URL || "http://localhost:4467");
  await click("Download chapter pack");
  await expect(p.locator(".tpTitle h1")).toHaveText("Chapter Teaching Pack");
  await expect(p.locator(".tpCount")).toContainText("8 resources selected");
  await click("Preview Teaching plan");
  await expect(p.locator(".lpSheet")).toContainText(
    "Fundamental Theorem of Arithmetic",
  );
  await click("Back to resources");
  await p.locator("#tpKeys").uncheck();
  await click("Preview Question bank");
  await expect(p.locator(".tpPreview")).not.toContainText("Teacher guide");
  await expect(p.locator(".tpPreview")).not.toContainText(
    "The highest common factor is",
  );
  await click("Close");
  await p.locator("#tpKeys").check();
  await p.locator("#tpAll").uncheck();
  await expect(p.locator('[data-pack="download"]')).toBeDisabled();
  await p.locator("#tp0").check();
  await p.locator("#tpSchool").fill("Example School");
  await click("Save pack");
  await click("All chapters");
  await expect(p.locator(".tpTitle h1")).toHaveText("Subject Teaching Pack");
  await click("Preview Teaching plan");
  await p.selectOption('[aria-label="Plan chapter"]', "1");
  await expect(p.locator(".lpSheet")).toContainText("Polynomials");
  await click("Back to resources");
  await click("Preview Teacher reference notes");
  const chapters = (await p.locator(".tpRail [data-chapter]").count()) - 1;
  await expect(p.locator(".tpPreview")).toHaveCount(chapters);
  await click("Close");
  await p.locator("#tpAll").uncheck();
  await p.locator("#tp7").check();
  const subjectZip = await Zip.loadAsync(
    await download("Download teaching pack"),
  );
  expect(
    Object.keys(subjectZip.files).filter((n) => n.endsWith(".docx")),
  ).toHaveLength(chapters);
  await p.locator('[name="tpOutput"][value="pdf"]').check();
  const combinedSubject = await download("Download teaching pack");
  expect(combinedSubject.subarray(0, 4).toString()).toBe("%PDF");
  await p.locator('[name="tpOutput"][value="zip"]').check();
  await click("Save pack");
  await p.locator('[data-chapter="0"]').click();
  await click("Saved Resources");
  await p.locator(".tpOptions [data-restore]").first().click();
  await expect(p.locator(".tpTitle h1")).toHaveText("Subject Teaching Pack");
  await expect(p.locator("#tp7")).toBeChecked();
  await p.locator('[data-chapter="1"]').click();
  await expect(p.locator(".tpTitle")).toContainText("Polynomials");
  await select("Subject", "Science");
  await expect(p.locator(".tpTitle")).toContainText("Science");
  await click("Saved Resources");
  await p
    .locator(".tpOptions [data-restore]")
    .filter({ hasText: "Real Numbers" })
    .first()
    .click();
  await expect(p.locator(".tpCount")).toContainText("1 resource selected");
  await expect(p.locator("#tpSchool")).toHaveValue("Example School");
  const zip = await Zip.loadAsync(await download("Download complete pack"));
  // The complete pack includes both formats of the teaching plan.
  expect(Object.keys(zip.files)).toHaveLength(
    presets["Complete Chapter"].length + 1,
  );
  expect(Object.keys(zip.files)).toEqual(
    expect.arrayContaining(["Teaching plan.pdf", "Teaching plan.docx"]),
  );
  for (const name of Object.keys(zip.files)) {
    const data = await zip.file(name).async("nodebuffer");
    if (name.endsWith(".pdf"))
      expect(data.subarray(0, 4).toString()).toBe("%PDF");
    else {
      const office = await Zip.loadAsync(data);
      const text = await office
        .file(
          name.endsWith(".pptx")
            ? "ppt/slides/slide1.xml"
            : "word/document.xml",
        )
        .async("string");
      expect(text).toContain("Example School");
    }
  }
  await p.locator('[name="tpOutput"][value="pdf"]').check();
  const pdf = await download("Download teaching pack");
  expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
  for (const level of [
    "Higher Secondary",
    "Engineering",
    "Degree Colleges",
    "Schools",
  ]) {
    await select("Education level", level);
    await expect(p.locator(".tpRow:visible [data-view]")).toHaveCount(
      presets.Essentials.length,
    );
    await expect(p.locator(".tpTitle p")).not.toHaveText("");
    await click("Preview Teacher reference notes");
    await expect(p.locator(".tpPreview")).not.toHaveText("");
    await click("Close");
  }
  for (const width of [1366, 1024, 768, 390]) {
    await p.setViewportSize({ width, height: 844 });
    expect(
      await p.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
  await click("Choose chapter");
  await expect(p.locator(".tpRail")).toBeVisible();
  expect(errors).toEqual([]);
  console.log(
    "Pack previews, saved settings, ZIP, PDF, DOCX, PPTX, four levels and responsive layouts passed.",
  );
} finally {
  console.log(
    errors,
    await p.locator(".tpSummary [role=status]").allTextContents(),
  );
  await browser.close();
}
