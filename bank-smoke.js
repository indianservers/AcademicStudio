import { preview } from "vite";
import { chromium, expect } from "@playwright/test";
const server = await preview({ preview: { host: "127.0.0.1" } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1510, height: 975 } });
  p.setDefaultTimeout(4500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", async (d) => {
    if (d.type() === "alert") errors.push(d.message());
    await d.accept();
  });
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const fill = (key, value) => p.fill("dialog [name=" + key + "]", value);
  const pick = (key, value) =>
    p.selectOption("dialog [name=" + key + "]", value);
  const snap = (name) =>
    p.screenshot({ path: "screenshots/" + name + ".png", fullPage: true });
  await p.goto(server.resolvedUrls.local[0]);
  await click("Question Bank");
  await click("Add question");
  await fill("text", "Solve 2x + 5 = 17.");
  await pick("type", "Numerical");
  await fill("answer", "7");
  await click("Save draft");
  await expect(p.locator(".bank")).toContainText("Solve 2x");
  await p.reload();
  await click("Question Bank");
  await click("Inspect");
  await expect(p.locator(".bank")).toContainText("Solve 2x");
  await click("Run validation");
  await expect(p.locator("#report")).toContainText("Expected 6");
  await snap("verification");
  await click("Solve supported maths");
  await click("Save draft");
  await click("Run validation");
  await click("Submit for review");
  await p.fill("#actions textarea, #actions input", "Checked substitution");
  await click("Approve question");
  await click("Publish");
  await expect(p.locator(".bank")).toContainText("Published");
  await click("Back to questions");
  await snap("bank");
  await p.locator("[data-select]").first().check();
  await click("Save collection");
  await fill("name", "Exam practice");
  await click("Save");
  await click("Export");
  await pick("format", "JSON");
  const downloaded = p.waitForEvent("download");
  await click("Download");
  const student = JSON.parse(
    await (
      await import("node:fs/promises")
    ).readFile(await (await downloaded).path(), "utf8"),
  );
  expect(student.length).toBe(1);
  expect(student[0].answer).toBeUndefined();
  await click("Import");
  await fill("exam", "Synthetic 2027");
  await p.setInputFiles("dialog [type=file]", {
    name: "sample.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("1. Define a factor. [2]\n2. Identify a prime. [3]"),
  });
  await p.check("dialog [type=checkbox]");
  await click("Import drafts");
  await click("Previous papers");
  await expect(p.locator("#work")).toContainText("Synthetic 2027");
  await click("Templates");
  await click("Create instances");
  await expect(p.locator("#grid")).toContainText("Numerical");
  // next checks
  expect(errors).toEqual([]);
  console.log("Question bank workflow passed");
} finally {
  await browser.close();
  server.httpServer.close();
}
