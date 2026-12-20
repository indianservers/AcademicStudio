import { chromium, expect } from "@playwright/test";
const browser = await chromium.launch({ channel: "chrome" });
const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
p.setDefaultTimeout(20000);
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
const panel = p.locator("main .aimerLinks");
const first = panel.locator(".aimerLine a");
const subject = (label) =>
  p.locator("main .cxSteps select[aria-label=Subject]").selectOption({ label });
try {
  await p.goto(process.env.STUDIO_URL || "http://localhost:4467");
  await expect(first).toHaveAttribute("href", /maths\.aimersociety\.com/);
  await panel.locator("summary").click();
  await expect(
    panel.locator("a[href*='tools.aimersociety.com']"),
  ).toBeVisible();
  await p.locator("main [data-topic='0:0']").click();
  await expect(first).toHaveAttribute("href", /factor-trees/);
  await expect(first).toHaveAttribute("target", "_blank");
  await p.locator("[data-pack-open]").click();
  await expect(first).toHaveAttribute("href", /maths\.aimersociety/);
  await p.locator("[data-view='0']").click();
  await expect(p.locator(".lpViewer .aimerLinks a").first()).toHaveAttribute(
    "href",
    /maths\.aimersociety/,
  );
  await p
    .getByRole("button", { name: "Back to resources", exact: true })
    .click();
  await p.locator("[data-pack=library]").last().click();
  await subject("Science");
  await expect(first).toHaveAttribute(
    "href",
    /chemistry.aimersociety.com\/#\/balancer/,
  );
  await p
    .locator("main .cxPanel summary")
    .filter({ hasText: "Electricity" })
    .first()
    .click();
  await expect(panel.locator("a[href$='/experiments/ohms-law']")).toHaveCount(
    1,
  );
  await p
    .locator("main .cxPanel [data-topic]")
    .filter({ hasText: "Resistors" })
    .first()
    .click();
  await expect(first).toHaveAttribute("href", /experiments\/ohms-law/);
  await p.setViewportSize({ width: 390, height: 844 });
  await panel.locator("summary").click();
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await p.setViewportSize({ width: 1440, height: 900 });
  await subject("English - Language and Literature");
  await expect(panel).toHaveCount(0);
  expect(errors).toEqual([]);
  console.log(
    "AIMER links passed in topic, chapter, pack, plan and mobile views",
  );
} finally {
  console.log(errors);
  await browser.close();
}
