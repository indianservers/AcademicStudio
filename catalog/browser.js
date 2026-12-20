import { preview } from "vite";
import { chromium, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";
const server = await preview({ preview: { host: "127.0.0.1" } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1520, height: 960 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(5000);
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await p.goto(server.resolvedUrls.local[0], { waitUntil:"domcontentloaded", timeout:60000 });
  await click("Account menu");
  await click("Administration");
  await click("Subject Master");
  await p.selectOption(".smFilters [name=board]", "CBSE");
  await p.selectOption(".smFilters [name=grade]", "12");
  await p.fill(".smFilters [name=q]", "083");
  await expect(p.locator("#smDetails .boardMapping")).toContainText("Database management");
  await p.selectOption(".smFilters [name=sector]", "All");
  await p.fill(".smFilters [name=q]", "Operating Systems");
  await expect(p.locator("#smDetails h2")).toHaveText("Operating Systems");
  await expect(p.locator("#smList .chosen .subjectTags")).toContainText(
    "JNTUH",
  );
  await expect(p.locator("#smList .chosen .subjectTags")).toContainText(
    "JNTUK",
  );
  await p.selectOption(".smFilters [name=university]", "JNTUH");
  await p.selectOption(".smFilters [name=programme]", "BBA");
  await p.fill(".smFilters [name=q]", "25BBA101");
  await expect(p.locator("#smDetails h2")).toHaveText(
    "Principles and Practices of Management",
  );
  await expect(p.locator("#smDetails .mappingPath")).toContainText(
    "Data Analytics",
  );
  await p.selectOption(".smFilters [name=university]", "JNTUK");
  await expect(p.locator(".smFilters [name=programme]")).toHaveValue("All");
  await p.selectOption(".smFilters [name=university]", "All");
  await p.fill(".smFilters [name=q]", "CS205ES");
  await p.selectOption(".smFilters [name=branch]", "CSE");
  await expect(p.locator("#smDetails h2")).toHaveText("Data Structures");
  await expect(p.locator("#smDetails")).toContainText("JNTUK");
  await mkdir("screenshots", { recursive: true });
  await p.screenshot({ path: "screenshots/subject-master.png" });
  await p.locator(".smMatch summary").click();
  const download = p.waitForEvent("download");
  await p.locator(".smMatch input").setInputFiles({
    name: "subjects.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("title,code\nData Structures,DS101\nNew subject,X20"),
  });
  expect((await download).suggestedFilename()).toBe("subject-matches.csv");
  await expect(p.locator(".smMatch [role=status]")).toContainText(
    "1 of 2 names need review",
  );
  await p
    .locator(".smCourse")
    .filter({ hasText: "CS205ES" })
    .getByRole("button", { name: "Add course" })
    .click();
  await p.fill("dialog [name=teacher]", "Faculty");
  await p.fill("dialog [name=date]", "2027-04-01");
  await p.fill("dialog [name=periods]", "30");
  await click("Add to workspace");
  await expect(p.locator("dialog")).not.toBeVisible();
  await p.reload();
  const direct = p.getByRole("button", { name: "Subject Master", exact: true }).first();
  const account = p.getByRole("button", { name: "Account menu", exact: true }).first();
  await direct.or(account).first().waitFor({ state: "visible" });
  if (!(await direct.isVisible())) {
    await click("Account menu");
    await click("Administration");
  }
  await click("Subject Master");
  await p.fill(".smFilters [name=q]", "CS205ES");
  await expect(p.locator("#smDetails")).toContainText("Open course");
  await click("Master topics");
  await p.fill(".smFilters [name=q]", "Boolean logic");
  await expect(p.locator("#smDetails h2")).toHaveText("Boolean algebra");
  await p.screenshot({ path: "screenshots/master-topics.png" });
  await p.locator('[data-jump="computer-science"]').click();
  await expect(p.locator("#smDetails h2")).toHaveText("Computer Science");
  await p.locator('[data-do="clear"]').click();
  await p.selectOption(".smFilters [name=board]", "AP State Board");
  await p.selectOption(".smFilters [name=band]", "Classes 6–8");
  await p.fill(".smFilters [name=q]", "Telugu");
  await expect(p.locator("#smDetails h2")).toHaveText("Telugu");
  await p.screenshot({ path: "screenshots/school-topics.png" });
  await p.setViewportSize({ width: 390, height: 840 });
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  expect(errors).toEqual([]);
  console.log("Subject Master search, linking, persistence, mobile passed");
} finally {
  await browser.close();
  server.httpServer.close();
}
