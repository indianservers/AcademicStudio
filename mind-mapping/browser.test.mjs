import { preview } from "vite";
import { chromium, expect } from "@playwright/test";
import fs from "node:fs/promises";
const server = await preview({ preview: { host: "127.0.0.1" } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 870 } });
  p.setDefaultTimeout(4500);
  const errors = [];
  p.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  p.on("dialog", async (d) => {
    console.log(d.message());
    await d.accept();
  });
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const q = (s) => p.locator(".mm " + s).first(),
    act = (k) => q('[data-do="' + k + '"]').click();
  const start = async () => {
    await click("Tools");
    await click("Mind Mapping Canvas");
    await q(".mm-node").waitFor();
  };
  await p.goto(server.resolvedUrls.local[0]);
  await start();
  await p.screenshot({ path: "screenshots/mind.png" });
  await q(".mm-input").selectOption({ index: 1 });
  await act("add");
  await q("[name=title]").fill("Synthetic branch");
  await p.keyboard.press("Enter");
  await expect(q(".mm-world")).toContainText("Synthetic branch");
  const node = q(".mm-node.picked");
  const b = await node.boundingBox();
  await p.mouse.move(b.x + 20, b.y + 22);
  await p.mouse.down();
  await p.mouse.move(b.x + 60, b.y + 42, { steps: 6 });
  await p.mouse.up();
  expect(Math.round((await node.boundingBox()).x - b.x)).toBe(40);
  await q(".mm-layout").selectOption("Horizontal tree");
  await act("save");
  await expect(q("output")).toContainText("Saved");
  await act("exit");
  await p.reload();
  await start();
  await act("library");
  await q("[data-open]").click();
  await expect(q(".mm-world")).toContainText("Synthetic branch");
  await expect(q(".mm-layout")).toHaveValue("Horizontal tree");
  await q(".mm-layout").selectOption("Vertical hierarchy");
  await act("save");
  await act("history");
  await q("dialog [data-i]").click();
  await q("dialog [name=mode]").selectOption("Current map");
  await click("Apply");
  await expect(q(".mm-layout")).toHaveValue("Horizontal tree");
  await act("save");
  await act("undo");
  await expect(q(".mm-layout")).toHaveValue("Vertical hierarchy");
  await act("redo");
  await expect(q(".mm-layout")).toHaveValue("Horizontal tree");
  await act("save");
  let backup;
  for (const format of [
    "PDF",
    "PNG",
    "SVG",
    "Markdown",
    "DOCX",
    "OPML",
    "JSON",
  ]) {
    await act("export");
    await q("[name=format]").selectOption(format);
    const download = p.waitForEvent("download");
    await click("Download");
    const file = await download;
    const data = await fs.readFile(await file.path());
    console.log(format, data.length);
    expect(data.length).toBeGreaterThan(60);
    if (format === "PDF") expect(data.slice(0, 4).toString()).toBe("%PDF");
    if (format === "JSON") backup = data;
  }
  await act("import");
  await q("[name=file]").setInputFiles({
    name: "backup.json",
    mimeType: "application/json",
    buffer: backup,
  });
  await click("Import");
  await expect(q(".mm-world")).toContainText("Synthetic branch");
  const temp = await browser.newPage();
  await temp.setContent(
    "<p>Chapter 1 Light</p><p>Refraction and reflection</p>",
  );
  const buffer = await temp.pdf();
  await act("pdf");
  await q("input[type=file]").setInputFiles({
    name: "Light.pdf",
    mimeType: "application/pdf",
    buffer,
  });
  await click("Extract");
  await click("Create source map");
  await expect(q(".mm-world")).toContainText("Refraction");
  await q(".mm-node:not(.central)").click();
  await q("details:has([data-do=image]) summary").click();
  await act("image");
  const png = await p.locator(".mm-mini").screenshot();
  await q("[name=file]").setInputFiles({
    name: "test.png",
    mimeType: "image/png",
    buffer: png,
  });
  await click("Attach");
  await expect(q("img[data-asset]")).toBeVisible();
  await act("save");
  await q("details:has([data-do=question]) summary").click();
  await act("question");
  await q("dialog [name=text]").fill("What is the synthetic example?");
  await q("dialog [name=answer]").fill("Reflection");
  await click("Add draft");
  await p.waitForFunction(() =>
    JSON.parse(
      localStorage.getItem("academic-studio-v1"),
    ).courses[0].questions.some(
      (v) => v.text === "What is the synthetic example?" && !v.approved,
    ),
  );
  await act("present");
  await act("next");
  await act("recall");
  await act("answer");
  await act("end");
  await act("exit");
  expect(errors).toEqual([]);
  console.log("Mind map browser workflow passed");
} finally {
  await browser.close();
  server.httpServer.close();
}
