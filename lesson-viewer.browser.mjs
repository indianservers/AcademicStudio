import { chromium, expect } from "@playwright/test";
import { readFile, writeFile } from "node:fs/promises";
import JSZip from "jszip";
const b = await chromium.launch({ channel: "chrome" }),
  p = await b.newPage({ viewport: { width: 1672, height: 941 } });
const errors = [];
p.on("pageerror", (err) => {
  errors.push(err.message);
  console.log(err.message);
});
p.setDefaultTimeout(6000);
const viewer = p.locator(".lpViewer");
const click = (name) =>
  viewer.getByRole("button", { name, exact: true }).click();
const preview = async () => p.locator("[data-view='0']").click();
async function download(name) {
  const event = p.waitForEvent("download", { timeout: 18000 });
  await click(name);
  return readFile(await (await event).path());
}
try {
  await p.goto(process.env.STUDIO_URL || "http://localhost:4467");
  await p.locator(".cx").waitFor();
  if (!(await p.locator(".tp").count()))
    await p.locator("[data-pack-open]").click();
  await preview();
  await expect(viewer.locator(".lpSheet h2")).toHaveText(
    "Fundamental Theorem of Arithmetic",
  );
  await expect(viewer.locator(".lpEdit")).toBeHidden();
  await expect(viewer.locator(".lpThumb")).toHaveCount(4);
  await click("Next page");
  await expect(viewer.locator("output")).toHaveText("2 / 4");
  await click("Zoom in");
  await expect(viewer.locator(".lpZoom select")).toHaveValue("110");
  await click("Fit to page");
  await click("Previous page");
  await click("Customize");
  await viewer.locator("[name=duration]").selectOption("50");
  await viewer.locator("[name=notes]").fill("Prepare a second factor tree.");
  await click("Apply changes");
  await expect(viewer.locator(".lpSheet")).toContainText("50 minutes");
  await viewer.locator("[name=keys]").check();
  await viewer.locator("[name=header]").check();
  await viewer.locator("[name=school]").fill("Example School");
  await viewer.locator("[data-page='3']").click();
  await expect(viewer.locator(".lpSheet")).toContainText("Answer key");
  const pdf = await download("Download PDF");
  expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
  expect(pdf.toString("latin1").match(/\/Type \/Page\b/g)).toHaveLength(4);
  if (process.env.PLAN_PROOF) {
    const start = pdf.indexOf(Buffer.from([255, 216, 255]));
    await writeFile(
      "screenshots/plan-proof.jpg",
      pdf.subarray(start, pdf.indexOf(Buffer.from([255, 217]), start) + 2),
    );
  }
  await viewer.locator("[value=docx]").check();
  const archive = await JSZip.loadAsync(await download("Download Word"));
  const xml = await archive.file("word/document.xml").async("string");
  for (const s of [
    "Example School",
    "Prepare a second factor tree.",
    "50 minutes",
    "Answer key",
    "w:tbl",
  ])
    expect(xml).toContain(s);
  await click("Back to resources");
  await preview();
  await expect(viewer.locator("h1")).toContainText("50-Minute");
  await viewer
    .locator(".lpSelectors select")
    .last()
    .selectOption({ label: "Science" });
  await preview();
  await expect(viewer.locator(".lpSheet")).not.toContainText(
    "prime factorisation",
  );
  await p.setViewportSize({ width: 390, height: 844 });
  await click("Download settings");
  await expect(viewer.locator(".lpSide")).toBeVisible();
  await click("Back to resources");
  expect(errors).toEqual([]);
  console.log(
    "Lesson navigation, customization, answer key, PDF, Word, persistence, subject switch and mobile controls passed.",
  );
} finally {
  console.log(await viewer.locator("[role=status]").allTextContents());
  await b.close();
}
