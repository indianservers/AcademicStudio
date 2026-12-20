import { preview } from "vite";
import { chromium, expect } from "@playwright/test";
import { diagrams, drawing } from "./library.js";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
const server = await preview({ preview: { host: "127.0.0.1" } }),
  browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1450, height: 950 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(4000);
  await page.goto(server.resolvedUrls.local[0]);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await click("Tools");
  await click("Diagram Studio");
  const q = (s) => page.locator(".ds " + s);
  await expect(q("[data-item]")).toHaveCount(50);
  await mkdir("screenshots", { recursive: true });
  await page.screenshot({ path: "screenshots/diagram-studio.png" });
  const action = (k) => q('[data-ds="' + k + '"]').click();
  expect(new Set(diagrams.map((d) => d.art)).size).toBe(50);
  for (const sub of ["Biology", "Chemistry"])
    expect(diagrams.filter((d) => d.subject === sub)).toHaveLength(25);
  await action("Practice");
  for (const d of diagrams) {
    await q('[data-item="' + d.id + '"]').click();
    await expect(q("h1")).toHaveText(d.title);
    expect(new Set(d.parts.map((p) => p.label)).size).toBe(4);
    const fields = q(".ds-answers select");
    await expect(fields).toHaveCount(4);
    for (let i = 0; i < 4; i++)
      await fields.nth(i).selectOption(d.parts[i].label);
    await action("check");
    await expect(q("output")).toHaveText("4 / 4");
  }
  await action("reset");
  await action("check");
  await expect(q("output")).toHaveText("0 / 4");
  await action("key");
  await expect(q(".ds-art")).toContainText("Catalysed path");
  await action("Study");
  for (const f of ["svg", "png"]) {
    const down = page.waitForEvent("download");
    await action(f);
    const data = await readFile(await (await down).path());
    expect(data.length).toBeGreaterThan(600);
    if (f === "png") expect(data.subarray(1, 4).toString()).toEqual("PNG");
  }
  await action("favorite");
  await action("saved");
  await expect(q("[data-item]")).toHaveCount(1);
  await action("saved");
  await action("Worksheet");
  await page.evaluate(() => {
    window.print = () => {};
  });
  for (const mode of ["Worksheet", "Study"]) {
    await action(mode);
    await action("pack");
    await page.evaluate(() => document.body.classList.add("ds-printing"));
    const buf = await page.pdf({ format: "A4", printBackground: true });
    await page.evaluate(() => document.body.classList.remove("ds-printing"));
    const file = await getDocument({ data: new Uint8Array(buf), verbosity: 0 })
      .promise;
    console.log(mode, file.numPages);
    expect(file.numPages).toBe(50);
    for (let i = 0; i < 50; i++) {
      const sheet = await file.getPage(i + 1),
        txt = (await sheet.getTextContent()).items.map((t) => t.str).join(" ");
      expect(txt).toContain(diagrams[i].title);
      if (mode === "Worksheet") expect(txt).not.toContain(diagrams[i].answer);
    }
    await file.cleanup();
    if (process.env.DIAGRAM_PACK)
      await writeFile("screenshots/Diagram-" + mode + ".pdf", buf);
  }
  await action("subject2");
  await expect(q("[data-item]")).toHaveCount(25);
  await q("[type=search]").fill("titration");
  await expect(q("[data-item]")).toHaveCount(1);
  await page.setViewportSize({ width: 390, height: 840 });
  await action("browse");
  await q("[data-item]").first().click();
  await action("back");
  await expect(page.locator(".ds")).toHaveCount(0);
  const gallery = await browser.newPage({
    viewport: { width: 1500, height: 1250 },
  });
  for (let i = 0; i < 2; i++) {
    await gallery.setContent(
      "<style>body{display:grid;align-content:start;grid-template-columns:repeat(5,1fr);font:14px Arial}svg{width:100%;height:auto}div{border:1px solid #ddd;text-align:center}</style>" +
        diagrams
          .slice(i * 25, i * 25 + 25)
          .map((d) => "<div>" + d.title + drawing(d) + "</div>")
          .join(""),
    );
    await gallery.screenshot({
      path: "screenshots/diagram-set-" + i + ".png",
      clip: { x: 0, y: 0, width: 1500, height: 812 },
    });
  }
  expect(errors).toEqual([]);
  console.log("All diagram checks passed");
} finally {
  await browser.close();
  await server.close();
}
