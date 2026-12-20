import { preview } from "vite";
import { chromium, expect } from "@playwright/test";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { extractRawText } from "mammoth";
const server = await preview({ preview: { host: "127.0.0.1" } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(5000);
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const q = (s) => p.locator(".wb " + s);
  await p.goto(server.resolvedUrls.local[0]);
  await click("Worksheet Studio");
  await click("Workbook Generator");
  await expect(q(".wb-question")).toHaveCount(5);
  await q("[data-field=title]").fill("Weekly practice");
  await q("[data-field=completed]").check();
  await click("Rebuild sections");
  await expect(q(".wb-question")).toHaveCount(2);
  await q(".wb-diagram").selectOption({ index: 0 });
  await click("Add diagram");
  await expect(q(".wb-figure svg")).toHaveCount(1);
  await click("Save draft");
  await click("← Back");
  await p.reload();
  await click("Worksheet Studio");
  await click("Open");
  await expect(q(".wb-figure svg")).toHaveCount(1);
  await expect(q(".wb-title").first()).toHaveText("Weekly practice");
  await click("← Back");
  // Use the generated workspace only in this isolated browser context.
  await p.evaluate(() => {
    const key = "academic-studio-v1";
    const db = JSON.parse(localStorage.getItem(key));
    const c = db.courses[0];
    const book = c.sheets[0];
    const topics = [
      [
        "Plant cells",
        "Cell walls",
        "Explain how a cell wall supports a plant cell.",
        "What would happen to a plant cell without a rigid cell wall as water enters it?",
        "The membrane would stretch as the cell took up water. Without the wall to resist expansion, the cell could burst.",
      ],
      [
        "Animal cells",
        "Cell membranes",
        "Relate the cell membrane to the movement of substances.",
        "Give two examples of substances that cross the membrane of a human muscle cell during exercise.",
        "Oxygen moves into the cell and carbon dioxide moves out.",
      ],
    ];
    c.subject = book.subject = "Biology";
    book.grade = "Class 10";
    book.institution = "Academic Studio · Sample";
    book.teacher = "";
    book.lines = 2;
    c.chapters = topics.map(([name, topic, outcome], i) => ({
      ...c.chapters[i],
      name,
      topics: topic,
      outcome,
      done: 1,
    }));
    c.questions = topics.map(([chapter, topic, outcome, text, answer], i) => {
      const question = {
        ...book.sets[i][0],
        chapter,
        topic,
        text,
        answer,
        minutes: 4,
      };
      book.sets[i] = [question];
      book.sections[i] = {
        chapter,
        title: chapter,
        outcome,
        notes: "",
        figures: [i],
      };
      return question;
    });
    book.filters.selected = c.chapters.map((ch) => ch.name);
    book.total = 14;
    book.used = book.minutes = 24;
    c.sheets = [book];
    localStorage.setItem(key, JSON.stringify(db));
  });
  await p.reload();
  await click("Worksheet Studio");
  await click("Open");
  await expect(q(".wb-figure svg")).toHaveCount(2);
  await expect(q(".wb-title").first()).toHaveText("Weekly practice");
  await mkdir("screenshots", { recursive: true });
  await p.screenshot({ path: "screenshots/workbook.png" });
  await click("Approve workbook");
  await p.evaluate(() => (window.print = () => {}));
  for (const key of [false, true]) {
    if (key) await click("Teacher key");
    await expect(q(".wb-key")).toHaveCount(key ? 4 : 0);
    await click("Print / PDF");
    await p.evaluate(() => document.body.classList.add("wb-printing"));
    const buffer = await p.pdf({ format: "A4", printBackground: true });
    await p.evaluate(() => document.body.classList.remove("wb-printing"));
    const file = await getDocument({
      data: new Uint8Array(buffer),
      verbosity: 0,
    }).promise;
    const pages = [];
    for (let i = 1; i <= file.numPages; i++)
      pages.push(
        (await (await file.getPage(i)).getTextContent()).items
          .map((item) => item.str)
          .join(" "),
      );
    expect(pages.length).toBe(3);
    expect(pages.join(" ").includes("Central vacuole")).toBe(key);
    expect(pages.join(" ").includes("Oxygen moves into")).toBe(key);
    if (process.env.WORKBOOK_SAMPLE)
      await writeFile(
        "screenshots/Biology-" + (key ? "teacher" : "student") + ".pdf",
        buffer,
      );
    const promise = p.waitForEvent("download");
    await click("Word");
    const path = await (await promise).path();
    const doc = await extractRawText({ buffer: await readFile(path) });
    expect(doc.value.includes("Central vacuole")).toBe(key);
    expect(doc.value.includes("Weekly practice")).toBe(true);
  }
  await click("Edit a copy");
  await click("Save draft");
  await click("← Back");
  await expect(
    p.getByText("Weekly practice · Copy", { exact: true }),
  ).toBeVisible();
  await click("Tools");
  await click("Workbook Generator");
  await expect(q(".wb-question")).toHaveCount(2);
  expect(errors).toEqual([]);
  console.log("Workbook browser checks passed");
} finally {
  await browser.close();
  server.httpServer.close();
}
