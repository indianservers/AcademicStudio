import { chromium, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";
const browser = await chromium.launch({ channel: "chrome" });
const p = await browser.newPage({ viewport: { width: 1672, height: 940 } });
p.setDefaultTimeout(4500);
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const step = (name) => p.locator('.cxSteps select[aria-label="' + name + '"]');
const level = (label) => step("Education level").selectOption({ label });
try {
  await p.goto(process.env.STUDIO_URL || "http://localhost:4467/");
  const sidebar = p.locator("body > aside");
  await expect(sidebar).toBeVisible();
  await expect(sidebar.locator(".active")).toHaveText("Home");
  expect((await p.locator("main").boundingBox()).x).toBe((await sidebar.boundingBox()).width);
  await click("Download chapter pack");
  await expect(p.locator(".tpTop")).toBeVisible();
  await expect(sidebar).toBeVisible();
  await click("Teacher Workspace");
  await expect(p.locator(".readyHead")).toBeVisible();
  await sidebar.locator("summary").click();
  await click("Subject Master");
  await expect(sidebar.locator(".active")).toHaveText("Subject Master");
  await click("Toggle navigation");
  await expect(sidebar).toBeHidden();
  await click("Toggle navigation");
  await click("Teacher workspace");
  await p.setViewportSize({ width: 390, height: 844 });
  await expect(sidebar).toBeHidden();
  await click("Toggle navigation");
  await sidebar.locator("summary").click();
  await click("Academic Command Center");
  await expect(sidebar).toBeHidden();
  await expect(p.locator(".cxTabs")).toBeVisible();
  await click("Toggle navigation");
  await click("Teacher workspace");
  await expect(sidebar).toBeHidden();
  await p.setViewportSize({ width: 1672, height: 940 });
  await click("Account menu");
  await click("Administration");
  await expect(p.locator("aside button.active")).toHaveText(
    "Academic Command Center",
  );
  await expect(p.locator(".cxPanel details[open]")).toHaveCount(1);
  await expect(p.locator(".cxCards")).toHaveCount(0);
  await click("HCF");
  await expect(p.locator(".cxExample")).toContainText("HCF = 2 × 3 = 6");
  await click("Common factors");
  await expect(p.locator("dialog [name=scope]")).toHaveValue("Concept");
  await expect(p.locator("dialog [name=concept]")).toHaveValue(
    "Common factors",
  );
  await p.keyboard.press("Escape");
  for (const [i, selector] of [
    "h1",
    ".cxRecord",
    ".bank [data-q=new]",
    ".cxLine",
    "h2",
    "[data-cx=mind]",
    ".libRoot h1",
    ".cxLine",
  ].entries()) {
    await p.locator(".cxTabs [data-tab]").nth(i).click();
    await expect(p.locator(".cxPane " + selector).first()).toBeVisible();
  }
  await click("Hide syllabus");
  await expect(p.locator(".cxPanel")).toBeHidden();
  await click("Show syllabus");
  await click("Toggle navigation");
  await expect(p.locator("aside")).toBeHidden();
  await click("Toggle navigation");
  await click("Explore Syllabus");
  await click("Academic Studio home");
  const open = p.locator(".cxPanel details[open]");
  await p.locator(".cxPanel summary").first().click();
  await mkdir("screenshots", { recursive: true });
  await p.screenshot({ path: "screenshots/curriculum-home.png" });
  await p.locator(".cxPanel summary").nth(1).click();
  await expect(open).toHaveCount(1);
  await expect(open).toContainText("Polynomials");
  await click("Edit subtopics & concepts");
  await p.fill("dialog [name=sub0]", "Polynomial degree");
  await p.fill("dialog [name=concept0]", "Highest exponent");
  await click("Save");

  await expect(p.locator(".cxReading")).toContainText("Highest exponent");
  for (const [name, fields] of [
    ["Higher Secondary", ["Board", "Stream", "Year"]],
    ["Degree Colleges", ["University", "Programme", "Semester"]],
    ["Engineering", ["University", "Regulation", "Branch", "Semester"]],
  ]) {
    await level(name);
    for (const key of fields) await expect(step(key)).toBeVisible();
    await expect(open).toHaveCount(1);
  }
  await p.reload();
  await click("Account menu");
  await click("Administration");
  await expect(step("Subject").locator("option:checked")).toHaveText(
    "Data Structures",
  );
  await click("Lesson Planning");
  await expect(p.locator("#course option:checked")).toContainText(
    "Data Structures",
  );
  await click("Question Bank");
  await expect(p.locator("#course option:checked")).toContainText(
    "Data Structures",
  );
  await click("Academic Studio home");
  await level("Schools");
  await click("Add course");
  for (const [name, v] of Object.entries({
    grade: "9",
    subject: "Test subject",
    teacher: "Teacher",
    term: "1",
    section: "B",
  }))
    await p.fill("dialog [name=" + name + "]", v);
  await p.selectOption("dialog [name=board]", "ICSE");
  await click("Save");
  await expect(step("Class").locator("option:checked")).toHaveText("Class 9");
  await p.reload();
  await click("Account menu");
  await click("Administration");
  await expect(step("Board").locator("option:checked")).toHaveText("ICSE");
  await expect(step("Class").locator("option:checked")).toHaveText("Class 9");
  await level("Engineering");
  await level("Schools");
  await expect(step("Board").locator("option:checked")).toHaveText("ICSE");
  await click("Source Library");
  await expect(p.locator("main")).not.toContainText("Text chunks");
  await click("Institutions & Settings");
  await click("Administration & indexing");
  await expect(p.locator("main")).toContainText("Ingestion Queue");
  await click("Academic Command Center");
  await p.setViewportSize({ width: 390, height: 844 });
  await expect(p.locator(".cx")).toBeVisible();
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await click("Toggle navigation");
  await click("Subjects & Topics");
  await expect(p.locator("main")).toContainText("Test subject");
  expect(errors).toEqual([]);
  console.log(
    "Home, curriculum hierarchy, subject filtering, persistence, chapter editing and mobile navigation passed",
  );
} finally {
  if (errors.length) console.error(errors);
  await browser.close();
}

