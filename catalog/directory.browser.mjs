import { chromium, expect } from "@playwright/test";
const b = await chromium.launch({ channel: "chrome" }),
  p = await b.newPage({ viewport: { width: 1600, height: 940 } });
p.setDefaultTimeout(6000);
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const select = (key, label) =>
  p.locator('select[aria-label="' + key + '"]').selectOption({ label });
try {
  await p.goto("http://localhost:4467");
  await expect(p.locator('select[aria-label="Subject"] option')).toHaveCount(
    85,
  );
  p.on("dialog", dialog=>dialog.accept());
  await p.locator('[data-action="extendCBSE"]').click();
  await expect(p.locator(".cxPanel details")).toHaveCount(14);
  await p.reload();
  await expect(p.locator(".cxPanel details")).toHaveCount(14);
  await expect(p.locator('[data-action="extendCBSE"]')).toHaveCount(0);
  await select("Subject", "Science");
  await expect(p.locator(".cxWork")).toContainText("Conservation of mass");
  await p.reload();
  await click("Account menu");
  await click("Administration");
  await expect(p.locator(".cxBar h2")).toHaveText("Science");
  await expect(p.locator(".cxPanel details")).toHaveCount(13);
  await p.reload();
  await click("Account menu");
  await click("Administration");
  await expect(p.locator(".cxBar h2")).toHaveText("Science");
  await click("Add to workspace");
  await expect(p.locator(".cxSource")).toHaveCount(0);
  await expect(p.locator('select[aria-label="Subject"] option')).toHaveCount(
    85,
  );
  await click("Lesson Planning");
  await expect(p.locator("#course option:checked")).toContainText("Science");
  await click("Academic Studio home");
  await select("Education level", "Engineering");
  await select("University", "JNTUA");
  await expect(p.locator('select[aria-label="Subject"] option:checked')).toHaveText("Communicative English");
  await select("University", "JNTUH");
  await expect(p.locator('select[aria-label="Subject"] option').nth(1)).toBeAttached();
  await select("Education level", "Degree Colleges");
  await select("University", "IGNOU");
  await select("Programme", "BCA");
  await click("Question Bank");
  await expect(p.locator("#course option:checked")).toContainText("BCA");
  expect(errors).toEqual([]);
  console.log("Catalogue to teaching and assessment passed");
} finally {
  console.log(errors);
  await b.close();
}
