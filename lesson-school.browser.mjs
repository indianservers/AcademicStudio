import { chromium, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import Zip from "jszip";
import { directoryRows } from "./catalog/explorer-directory.js";
const browser = await chromium.launch({ channel: "chrome" });
const p = await browser.newPage({ viewport: { width: 1672, height: 941 } });
p.setDefaultTimeout(5000);
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
const v = p.locator(".lpViewer");
const select = (label, value) =>
  p
    .locator('main .cxSteps select[aria-label="' + label + '"]')
    .selectOption({ label: value });
const click = (name) => v.getByRole("button", { name, exact: true }).click();
const open = () => p.locator("[data-view='0']").click();
try {
  await p.goto(process.env.STUDIO_URL || "http://localhost:4467");
  await p.locator("[data-pack-open]").click();
  for (const board of new Set(
    directoryRows.filter((c) => c.segment === "School").map((c) => c.board),
  )) {
    await select("Board", board);
    await open();
    await expect(v.locator(".lpSheet h2")).not.toHaveText("");
    await expect(
      v.locator(".lpSelectors select[aria-label=Board] option:checked"),
    ).toHaveText(board);
    await click("Back to resources");
    console.log(board);
  }
  await select("Board", "IB");
  await select("Class", "Class 6");
  await select("Subject", "Mathematics");
  await open();
  await expect(v.locator(".lpSheet")).toContainText("Suggested topics");
  await v.locator(".lpTopicButton").click();
  await v.locator(".lpPick").selectOption({ label: "Integers" });
  await expect(v.locator("[name=syllabusTopics]")).toHaveValue("Integers");
  await v
    .locator("[name=syllabusTopics]")
    .fill("Equivalent ratios\nRatio tables");
  await click("Apply changes");
  await expect(v.locator(".lpSheet h2")).toHaveText("Equivalent ratios");
  await click("Back to resources");
  await open();
  await expect(v.locator(".lpSheet h2")).toHaveText("Equivalent ratios");
  await v.locator("[value=docx]").check();
  const download = p.waitForEvent("download");
  await click("Download Word");
  const zip = await Zip.loadAsync(
    await readFile(await (await download).path()),
  );
  const word = await zip.file("word/document.xml").async("string");
  expect(word).toContain("Equivalent ratios");
  expect(word).toContain("Teacher topics");
  await click("Back to resources");
  await select("Board", "Cambridge");
  await select("Class", "Class 6");
  await select("Subject", "Mathematics");
  await open();
  await expect(v.locator(".lpSheet")).not.toContainText("Equivalent ratios");
  await click("Back to resources");
  await select("Class", "Nursery");
  await select("Subject", "Music");
  await open();
  await expect(v.locator(".lpSheet")).toContainText("Clap a short rhythm");
  await p.screenshot({ path: "screenshots/lesson-school.png" });
  await p.setViewportSize({ width: 390, height: 844 });
  await click("Download settings");
  await v.locator(".lpTopicButton").click();
  await expect(v.locator("[name=syllabusTopics]")).toBeVisible();
  expect(
    await v
      .locator(".lpEdit")
      .evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBeLessThan(2);
  expect(errors).toEqual([]);
  console.log(
    "All boards, topic isolation, Word export and mobile editor passed",
  );
} finally {
  await browser.close();
}
