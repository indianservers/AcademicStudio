import { preview } from "vite";
import { chromium, expect } from "@playwright/test";
const server = await preview({ preview: { host: "127.0.0.1" } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 850 } });
  p.setDefaultTimeout(3000);
  const errors = [];
  p.on("pageerror", (err) => {
    console.log(err.message);
    errors.push(err.message);
  });
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await p.goto(server.resolvedUrls.local[0]);
  await click("Tools");
  await p.locator(".vnode").first().waitFor();
  const node = p.locator(".vnode").nth(1);
  const box = await node.boundingBox();
  await p.mouse.move(box.x + 10, box.y + 10);
  await p.mouse.down();
  await p.mouse.move(box.x + 43, box.y + 30, { steps: 4 });
  await p.mouse.up();
  expect((await node.boundingBox()).x).toBeCloseTo(box.x + 33, 0);
  await click("+ Branch");
  await p.keyboard.type("Test branch");
  await p.keyboard.press("Enter");
  await click("Save a copy");
  await p.reload();
  await click("Tools");
  await p.selectOption("#vopen", "0");
  await expect(p.locator(".vcanvas")).toContainText("Test branch");
  await click("Flowchart");
  await click("+ Decision");
  await p.keyboard.type("Is it ready?");
  await p.keyboard.press("Enter");
  await click("Save a copy");
  await expect(p.locator(".vdecision")).toHaveText("Is it ready?");
  for (const mode of [1, 2, 4, 5]) {
    await p.click('[data-mode="' + mode + '"]');
    await expect(p.locator("#vpaper")).not.toBeEmpty();
    if (mode === 2) await expect(p.locator(".vbar").first()).toBeVisible();
  }
  const temp = await browser.newPage();
  await temp.setContent("<p>Unit I: Motion</p><p>Velocity, Speed</p>");
  const buffer = await temp.pdf();
  await p.locator(".visual [data-action=upload]").click();
  await p.setInputFiles("dialog input[type=file]", {
    name: "Motion.pdf",
    mimeType: "application/pdf",
    buffer,
  });
  await p.check("dialog [name=authorization]");
  await click("Extract syllabus");
  await p.locator("dialog[open]").waitFor({ state: "hidden" });
  await click("Tools");
  await p.selectOption("#vsource", { label: "Motion.pdf (draft)" });
  await expect(p.locator(".vcanvas")).toContainText("Velocity");
  await click("Flowchart");
  await expect(p.locator(".vcanvas")).toContainText("Speed");
  expect(errors).toEqual([]);
  console.log("Visual tools passed");
} finally {
  await browser.close();
  server.httpServer.close();
}
