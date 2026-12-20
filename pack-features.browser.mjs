import { chromium, expect } from "@playwright/test";
import JSZip from "jszip";
import { readFile } from "node:fs/promises";
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: 1366, height: 880 } });
p.setDefaultTimeout(5000);
const errors = [];
p.on("pageerror", (e) => {
  errors.push(e.message);
  console.log(e.message);
});
const $ = (sel) => p.locator(sel);
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const pack = async () => {
  const event = p.waitForEvent("download", { timeout: 25000 });
  await click("Download teaching pack");
  return JSZip.loadAsync(await readFile(await (await event).path()));
};
try {
  await p.goto(process.env.STUDIO_URL || "http://localhost:4467");
  await $("[data-pack-open]").click();
  await $("#packScope").selectOption({ index: 1 });
  await expect($(".tpTitle h1")).toHaveText("Topic Teaching Pack");
  await $("#packPreset").selectOption("Complete Chapter");
  await expect($(".tpCount")).toContainText("19 resources");
  await $("#packEdition").selectOption("Student");
  await expect($("#tpKeys")).toBeDisabled();
  await expect($("#tp0")).not.toBeVisible();
  await $("#packPreset").selectOption("Student Study Pack");
  await expect($(".tpCount")).toContainText("5 resources");
  await click("Customize");
  await $(".packForm [name=duration]").fill("50");
  await $(".packForm [name=teacher]").fill("Teacher Test");
  await $(".packForm [name=level]").selectOption("Advanced");
  await $(".packForm [name=heading]").fill("Academic Year");
  await $(".packForm [name=footer]").fill("Revision copy");
  await $(".packForm [name=link]").fill("https://example.com/revision");
  await $(".packForm [type=file]").setInputFiles({
    name: "school.png",
    mimeType: "image/png",
    buffer: await p.screenshot({ clip: { x: 0, y: 0, width: 80, height: 80 } }),
  });
  await click("Apply to pack");
  await click("Preview Student workbook");
  await expect($(".tpPreview")).toContainText("Extension");
  await expect($(".tpPreview")).not.toContainText("Teacher guide");
  await click("Edit copy");
  await $(".packEdit").fill("Custom student copy");
  await click("Apply edits");
  await $("#tpAll").check();
  await $("#tpAll").uncheck();
  await $("#tp4").check();
  await $('[data-format="4"]').selectOption("DOCX");
  const zip = await pack();
  expect(Object.keys(zip.files)).toEqual(["Student workbook.docx"]);
  const word = await JSZip.loadAsync(
    await zip.file("Student workbook.docx").async("nodebuffer"),
  );
  expect(await word.file("word/document.xml").async("string")).toContain(
    "Custom student copy",
  );
  expect(await word.file("word/footer1.xml").async("string")).toContain(
    "Teacher Test",
  );
  expect(await word.file("word/header1.xml").async("string")).toContain(
    "Academic Year",
  );
  expect(word.file(/media\/.+png/).length).toBe(2);
  await click("Save pack");
  await $("#packPreset").selectOption("Quick Class");
  await expect($("#tpKeys")).toBeChecked();
  await click("Save pack");
  await $('[data-pack="saved"]').click();
  await expect($("[data-restore]")).toHaveCount(2);
  await click("Close");
  const quick = await pack();
  const deck = await JSZip.loadAsync(
    await quick.file("Classroom presentation.pptx").async("nodebuffer"),
  );
  expect(await deck.file("ppt/slides/slide1.xml").async("string")).toContain(
    "Revision copy",
  );
  expect(
    await deck.file("ppt/slides/_rels/slide1.xml.rels").async("string"),
  ).toContain("https://example.com/revision");
  expect(
    (await quick.file("Teaching plan.pdf").async("nodebuffer")).toString(
      "latin1",
    ),
  ).toContain("https://example.com/revision");
  await click("Preview Teaching plan");
  await expect($(".lpSheet")).toContainText("50 minutes");
  await click("Back to resources");
  await $('[data-pack="present"]').click();
  await expect($(".packScreen")).toBeVisible();
  await p.keyboard.press("ArrowRight");
  await expect($(".packScreen small")).toContainText("2 /");
  await click("Mark taught");
  await click("History");
  await expect($(".tpDialog")).toContainText("Presented");
  await click("Close");
  await click("Run interactive quiz");
  await click("Reveal answer");
  await expect($(".packScreen strong")).toBeVisible();
  await click("Close");
  await click("Plan week");
  await $(".weekRows > div")
    .first()
    .getByLabel("Lesson topic")
    .selectOption({ index: 1 });
  await click("Build weekly pack");
  await expect($(".tpTitle h1")).toHaveText("Weekly Teaching Pack");
  await click("Preview Practice worksheet");
  await expect($(".tpPreview")).toHaveCount(5);
  await click("Close");
  await click("Save pack");
  await $('[data-chapter="1"]').click();
  await $('[data-pack="saved"]').click();
  await $("[data-restore]").first().click();
  await expect($(".tpTitle h1")).toHaveText("Weekly Teaching Pack");
  await $('[data-pack="account"]').click();
  await click("Administration");
  await click("Content coverage");
  await expect($(".packMetrics")).toContainText("Topics");
  await $(".packCoverage [data-close]").click();
  expect(errors).toEqual([]);
  console.log(
    "Topic, presets, editions, branded Word, QR, edits, classroom, history, weekly save and coverage passed",
  );
} finally {
  await b.close();
}
