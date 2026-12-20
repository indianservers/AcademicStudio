import { preview } from "vite";
import { chromium, expect } from "@playwright/test";
const server = await preview({ preview: { host: "127.0.0.1" } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(3500);
  p.on("pageerror", console.log);
  const errors = [];
  p.on("pageerror", (error) => errors.push(error.message));
  await p.goto(server.resolvedUrls.local[0]);
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  for (const name of [
    "Question Paper Studio",
    "Create paper",
    "Generate",
    "Approve",
    "Answer key",
  ])
    await click(name);
  await expect(p.locator("article")).toContainText("1. 6");
  const saved = p.waitForEvent("download");
  await click("Word");
  expect((await saved).suggestedFilename()).toMatch(/docx$/);
  for (const name of [
    "Worksheet Studio",
    "Create worksheet",
    "Generate",
    "Approve",
    "Academic Analytics",
    "Lesson Planning",
    "Subjects & Topics",
    "Open navigation",
    "Question Bank",
    "Institutions & Settings",
  ])
    await click(name);
  await p.reload();
  await click("Question Paper Studio");
  await click("Open");
  await expect(p.locator("article")).toContainText("HCF");
  expect(errors).toEqual([]);
  console.log("Smoke passed");
} finally {
  await browser.close();
  server.httpServer.close();
}
