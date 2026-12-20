import { preview } from "vite";
import { chromium, expect } from "@playwright/test";
const server = await preview({ preview: { host: "127.0.0.1" } }),
  browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
  });
  p.setDefaultTimeout(3000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const snap = async (name) => {
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({
      path: "screenshots/" + name + ".png",
      animations: "disabled",
    });
  };
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await p.goto(server.resolvedUrls.local[0]);

  await click("Subjects & Topics");
  await click("Calendar");
  await expect(p.locator(".teachCalendar").first()).toBeVisible();
  await click("Units");
  await p.fill(".teachSide [name=notes]", "Reviewed lesson");
  await p.fill(".teachSide [name=taught]", "1");
  await p.locator(".teachSide form button.primary").click();
  await p.reload();
  await click("Subjects & Topics");
  await expect(p.locator(".teachSide [name=notes]")).toHaveValue(
    "Reviewed lesson",
  );
  await snap("teaching");
  await p.reload();
  await click("Topics Studio");
  await p.fill(".smFilters [name=q]", "Binary trees");
  await p.locator("[data-link]").click();
  await p
    .locator("dialog[open] select[name=id]")
    .selectOption({ label: "Trees" });
  await p
    .locator("dialog[open] select[name=type]")
    .selectOption("Prerequisite");
  await click("Save link");
  await expect(p.locator(".relNode.type0")).toContainText("Trees");
  await p.reload();
  await click("Topics Studio");
  await p.fill(".smFilters [name=q]", "Binary trees");
  await expect(p.locator(".relNode.type0")).toContainText("Trees");
  await snap("relationships");
  await click("List");
  await click("Remove");
  await expect(p.locator(".relNode.type0")).toHaveCount(0);
  await p.locator("[data-create]").click();
  await p.fill("dialog [name=names]", "Synthetic workspace topic");
  await click("Save");
  await expect(p.locator("#smDetails h2")).toHaveText(
    "Synthetic workspace topic",
  );
  await p.reload();
  await click("Subject Master");
  for (const [k, v] of Object.entries({
    branch: "ECE",
    university: "ANU",
    regulation: "R22",
  }))
    await p.selectOption(".smFilters [name=" + k + "]", v);
  await p
    .locator(".smSubject")
    .filter({ hasText: "Electronic Devices and Circuits" })
    .first()
    .click();
  await snap("catalogue");
  expect(errors).toEqual([]);
  console.log("Studio checks passed");
} finally {
  await browser.close();
  server.httpServer.close();
}
