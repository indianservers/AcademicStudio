import { preview } from "vite";
import { chromium, expect } from "@playwright/test";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import Zip from "jszip";
import { fixture } from "./exam/demo.js";
import { views, printHTML, html, blocks } from "./exam/documents.js";
import { handoff } from "./exam/workflow.js";
import { letter } from "./exam/blueprint.js";
const server = await preview({ preview: { host: "127.0.0.1" } });
const browser = await chromium.launch({ channel: "chrome", headless: true });
const dir = "screenshots/phase4/";
await mkdir(dir, { recursive: true });
const p = await browser.newPage({ viewport: { width: 1580, height: 1020 } });
p.setDefaultTimeout(4500);
const errors = [];
p.on("pageerror", (e) => {
  errors.push(e.message);
  console.error(e.message);
});
p.on("dialog", async (d) => {
  if (d.type() === "alert") {
    errors.push(d.message);
    console.error(d.message);
  }
  await d.accept();
});
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const cmd = (k) => p.locator('[data-exam="' + k + '"]').click();
const snap = (name) =>
  p.screenshot({ path: dir + name + ".png", fullPage: true });
const saved = () =>
  p.evaluate(
    () =>
      JSON.parse(localStorage.getItem("academic-studio-v1")).courses[0]
        .exams[0],
  );
const submit = () => p.locator("dialog form > button.primary").click();
try {
  await p.goto(server.resolvedUrls.local[0]);
  await click("Question Paper Studio");
  await click("New blueprint");
  await click("Check feasibility");
  await expect(p.locator(".estatus")).toContainText("Feasible");
  await click("Generate sets");
  await expect(p.locator(".epage")).toContainText("HCF");
  const { db, c, e } = fixture();
  c.exams = [e];
  await p.evaluate(
    (data) => localStorage.setItem("academic-studio-v1", JSON.stringify(data)),
    db,
  );
  await p.reload();
  await click("Question Paper Studio");
  await click("Edit / view");
  await click("Check feasibility");
  await expect(p.locator(".estatus")).toContainText("4 complete");
  await snap("blueprint");
  await click("Generate sets");
  await cmd("pin:0");
  const before = await saved();
  await cmd("replace:1");
  await submit();
  await expect(p.locator("dialog")).not.toBeVisible();
  const changed = await saved();
  expect(changed.sets[0][1].id).not.toEqual(before.sets[0][1].id);
  await click("Regenerate unlocked");
  await expect(p.locator("[data-exam=refresh]")).toBeEnabled();
  expect((await saved()).sets[0][0]).toEqual(before.sets[0][0]);
  await cmd("rubric:0");
  await p.fill(
    "[name=steps]",
    "1 | Correct multiplication setup\n1 | Correct product and working",
  );
  await submit();
  await snap("editor");
  await click("Compare");
  await snap("comparison");
  await click("Submit");
  await click("Return");
  await p.fill("[name=decision]", "Clarify the working requirement.");
  await submit();
  await click("Revise");
  await click("Configure");
  await p.fill(
    "[name=instructions]",
    "Show calculations for every attempted question.",
  );
  await submit();
  await click("Submit");
  await click("Approve");
  await p.fill("[name=decision]", "Practice review complete.");
  await submit();
  await click("Lock");
  await click("Schedule release");
  await submit();
  await expect(p.locator(".exam")).toContainText("Open local release");
  await snap("moderation");
  await p.reload();
  await click("Question Paper Studio");
  await click("Edit / view");
  const exam = await saved();
  expect(exam.status).toEqual("Locked");
  const get = p.waitForEvent("download");
  const start = performance.now();
  await click("All Word files");
  const file = await get;
  const elapsed = performance.now() - start;
  const zip = await Zip.loadAsync(await readFile(await file.path()));
  expect(Object.keys(zip.files)).toHaveLength(16);
  const viewer = await browser.newPage();
  await viewer.setContent("<body></body>");
  await viewer.addScriptTag({ path: "node_modules/jszip/dist/jszip.min.js" });
  await viewer.addScriptTag({
    path: "node_modules/docx-preview/dist/docx-preview.min.js",
  });
  const pdf = await browser.newPage();
  let ms = 0;
  for (let j = 0; j < 4; j++)
    for (const view of views) {
      const name = letter(j) + "-" + view;
      const doc = await zip.file(name + ".docx").async("nodebuffer");
      await writeFile(dir + name + ".docx", doc);
      const text = await viewer.evaluate(async (base) => {
        document.body.replaceChildren();
        await window.docx.renderAsync(
          Uint8Array.from(atob(base), (ch) => ch.charCodeAt(0)),
          document.body,
        );
        return document.body.innerText;
      }, doc.toString("base64"));
      for (const block of blocks(exam, j, view))
        expect(text.replace(/\s/g, "")).toContain(
          block.text.replace(/\s/g, ""),
        );
      await viewer
        .locator("section.docx")
        .first()
        .screenshot({ path: dir + name + "-word.png" });
      const t = performance.now();
      await pdf.setContent(printHTML(exam.config, html(exam, j, view)));
      const bytes = await pdf.pdf({
        path: dir + name + ".pdf",
        preferCSSPageSize: true,
        printBackground: true,
      });
      ms += performance.now() - t;
      expect(bytes.length).toBeGreaterThan(5000);
      zip.file(name + ".pdf", bytes);
    }
  const report = JSON.stringify(handoff(exam), null, 2);
  zip.file("comparison.json", report);
  await writeFile(dir + "comparison.json", report);
  await writeFile(
    dir + "synthetic-exams.zip",
    await zip.generateAsync({ type: "nodebuffer" }),
  );
  console.log("16 DOCX bundle ms", elapsed, "16 PDF total ms", ms);
  await p.setViewportSize({ width: 390, height: 840 });
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  expect(errors).toEqual([]);
  console.log("Exam workflow passed");
} catch (error) {
  await snap("failure");
  throw error;
} finally {
  await browser.close();
  server.httpServer.close();
}
