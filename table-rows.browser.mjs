import { chromium, expect } from "@playwright/test";
import { fixture } from "./exam/demo.js";
import { preview } from "vite";
const server = await preview({ preview: { host: "127.0.0.1" } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(4000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const row = (key) => p.locator('[data-row="' + key + '"]').first();
  const cell = (key, i = 2) =>
    row(key)
      .locator("td")
      .nth(i - 1)
      .click();
  const close = async () => {
    await p.locator("dialog[open] [data-action=close]").click();
  };
  await p.goto(server.resolvedUrls.local[0]);
  await click("Institutions & Settings");
  await click("Administration & indexing");
  await cell("workspace");
  await expect(p.locator("main")).toContainText("Curriculum Builder");
  await click("Question Bank");
  const box = p.locator("[data-select]").first();
  await box.click();
  await expect(box).toBeChecked();
  await cell("inspect");
  await click("Back to questions");
  await click("Coverage");
  await cell("link");
  await expect(p.locator("dialog[open]")).toBeVisible();
  await close();
  const { db, c, e } = fixture();
  c.exams = [e];
  await p.evaluate(
    (data) => localStorage.setItem("academic-studio-v1", JSON.stringify(data)),
    db,
  );
  await p.reload();
  await click("Question Paper Studio");
  await cell("exam");
  await cell("edit");
  await close();
  await cell("link");
  await expect(p.locator("dialog[open]")).toContainText("available");
  await close();
  await click("Generate sets");
  await click("Compare");
  await row("details").focus();
  await p.keyboard.press("Enter");
  await expect(p.locator(".rowDetails")).toContainText("Overlap");
  await p.keyboard.press("Escape");
  await cell("link");
  await expect(p.locator(".epage")).toBeVisible();
  await click("Subject Master");
  await p.fill(".smFilters [name=q]", "CS205ES");
  await p.locator(".courseRow[data-row] strong").first().click();
  await expect(p.locator(".rowDetails")).toContainText("CS205ES");
  await p.locator(".rowDetails button").click();
  expect(errors).toEqual([]);
  console.log(
    "Workspace, question selection and inspection, coverage, exams, blueprint, stock, set comparison and course mapping row checks passed",
  );
} finally {
  await browser.close();
  server.httpServer.close();
}
