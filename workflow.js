import { preview } from "vite";
import { chromium, expect } from "@playwright/test";
import { Document, Paragraph, Packer } from "docx";
const server = await preview({ preview: { host: "127.0.0.1" } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1600, height: 940 } });
  p.setDefaultTimeout(4500);
  const errors = [];
  p.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  p.on("dialog", async (d) => {
    if (d.type() === "alert") errors.push(d.message());
    await d.accept();
  });
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const snap = async (name) => {
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({
      path: "screenshots/" + name + ".png",
      fullPage: true,
    });
  };
  await p.goto(server.resolvedUrls.local[0]);
  await p.locator(".cx").waitFor();
  await snap("command");
  await click("Lesson Planning");
  await snap("lessons");
  await click("Question Paper Studio");
  await click("Create paper");
  await click("Generate");
  await snap("paper");
  await click("Academic Command Center");
  for (const [stage, grade, school, seg] of [
    ["Early years", "Nursery", "Pre-primary school", "School"],
    ["Postgraduate", "M.Tech", "University", "Engineering"],
  ]) {
    await click("Add course");
    for (const [name, value] of Object.entries({
      stage,
      institutionType: school,
      segment: seg,
    }))
      await p.selectOption("dialog [name=" + name + "]", value);
    for (const [name, value] of Object.entries({
      grade,
      subject: "Water",
      term: "1",
      section: "A",
      teacher: "Faculty",
    }))
      await p.fill("dialog [name=" + name + "]", value);
    await click("Save");
    await expect(p.locator("main")).toContainText(grade);
  }
  const page = await browser.newPage();
  await page.setContent("<p>Unit I: Hydrology</p><p>Rainfall, Drainage</p>");
  const pdf = await page.pdf();
  const word = await Packer.toBuffer(
    new Document({
      sections: [
        {
          children: [
            new Paragraph("Unit II: Oceans"),
            new Paragraph("Currents,Tides"),
          ],
        },
      ],
    }),
  );
  for (const [name, buffer, topic] of [
    ["water.pdf", pdf, "Rainfall"],
    ["marine.docx", word, "Currents"],
    [
      "notes.txt",
      Buffer.from(
        "Chapter 3: Rivers\nChannels, Deltas\nChapter 4: Climate\nSeasons, Monsoon",
      ),
      "Monsoon",
    ],
  ]) {
    await click("Academic Command Center");
    await click("Source Library");
    await p.locator('[data-action="upload"]').first().click();
    await p.setInputFiles("dialog input[type=file]", {
      name,
      mimeType: "application/octet-stream",
      buffer,
    });
    await p.check("dialog [name=authorization]");
    await click("Extract syllabus");
    try {
      await p.locator("#editor").waitFor();
    } catch (e) {
      console.log(name, await p.locator("dialog").innerText());
      throw e;
    }
    if (name.endsWith("txt")) {
      await p.fill("#editor [name=outcome]", "Explain river channels");
      await click("Save edits");
      await snap("review");
    }
    await click("Review & Approve");
    await expect(p.locator(".map")).toContainText(topic);
    await p.reload();
    await click("Knowledge Brain");
    await p.selectOption("#course", "5");
    await expect(p.locator(".map")).toContainText(topic);
  }
  await click("Channels");
  await expect(p.locator("main")).toContainText("Explain river channels");
  await snap("brain");
  await p.fill("#search input", "monsoon");
  await click("Search");
  await expect(p.locator(".map")).not.toContainText("Rainfall");
  await expect(p.locator(".map")).toContainText("Monsoon");
  await click("Source Library");
  await expect(p.locator(".libPreview article")).toContainText("Monsoon");
  await click("Add source");
  const notes = {
    name: "climate-notes.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(
      "Chapter 1: Monsoon\nTopics: Monsoon\nDefinition: A seasonal shift in prevailing wind direction.",
    ),
  };
  async function submitNotes() {
    await p.setInputFiles("dialog input[type=file]", notes);
    await p.check("dialog [name=authorization]");
    await click("Process source");
  }
  await submitNotes();
  await expect(p.locator(".libPreview article")).toContainText(
    "seasonal shift",
  );
  await click("Topic links");
  await p.getByLabel("Climate / Monsoon").check();
  await click("Approve links");
  await p.locator('.libPreview [data-lib="chunks"]').click();
  await click("Next");
  await expect(p.locator(".libPreview")).toContainText("SHA-256");
  await snap("sources");
  await click("Add source");
  await submitNotes();
  await expect(p.locator("dialog [role=alert]")).toContainText(
    "already exists",
  );
  await p.keyboard.press("Escape");
  await click("Knowledge Brain");
  await click("Monsoon");
  await expect(p.locator(".knowledge .card").last()).toContainText(
    "climate-notes.txt",
  );
  await p.keyboard.press("Control+k");
  await p.getByLabel("Academic query").fill("seasonal shift");
  await click("Find");
  await expect(p.locator("#matches")).toContainText("climate-notes.txt");
  if (process.env.TEST_EMBEDDINGS === "1") {
    await p.selectOption("#ranking", "Hybrid");
    await click("Find");
    await expect(p.locator(".brainStudio [role=status]")).toContainText(
      "Hybrid ranking",
      { timeout: 150000 },
    );
    await expect(p.locator("#matches")).toContainText("climate-notes.txt");
    await p.selectOption("#academicType", "Definition");
    await click("Find");
    await expect(p.locator("#matches")).toContainText("seasonal shift");
  }
  await click("Save search");
  await click("Inspect evidence");
  await expect(p.locator(".libPreview article")).toContainText(
    "seasonal shift",
  );
  await click("Academic Search");
  await expect(p.locator("#history")).toContainText("seasonal shift");
  await click("Knowledge Studio");
  await p.selectOption("#knowledgeChapter", { label: "Climate" });
  await p.selectOption("#knowledgeTopic", { label: "Monsoon" });
  await click("Extract from sources");
  await expect(p.locator("#definition")).toHaveValue(/seasonal shift/);
  await click("Save draft");
  await click("Approve saved draft");
  await expect(p.locator("#state")).toContainText("Approved");
  await snap("knowledge-unit");
  await click("Search");
  await p.selectOption("#academicType", "Knowledge unit");
  await click("Find");
  await expect(p.locator("#matches")).toContainText("Faculty approved");
  await click("Knowledge Graph");
  const target = async (name) => {
    await p.selectOption("#target", {
      label: name + " · Water / Climate · M.Tech",
    });
  };
  await target("Monsoon");
  await p.locator(".network canvas").first().waitFor();
  await click("Relationships");
  await click("Use suggestion");
  await p.selectOption("#kind", "REQUIRES");
  await p.fill("#reason", "Review seasonal changes before studying monsoons.");
  await click("Submit for review");
  await click("Review link");
  await click("Approve link");
  await expect(p.locator(".explorer")).toContainText(
    "Pending relationships · 0",
  );
  await p.reload();
  await click("Knowledge Graph");
  await p.selectOption("#course", "5");
  await target("Monsoon");
  await click("Learning path");
  await expect(p.locator(".explorer")).toContainText("1. Seasons");
  await expect(p.locator(".explorer")).toContainText("2. Monsoon");
  await click("Graph");
  await p.locator(".network canvas").first().waitFor();
  await snap("knowledge-graph");
  await click("Assistant");
  await p.fill("#question", "What is a monsoon?");
  await click("Ask Brain");
  await expect(p.locator(".explorer .g-block").first()).toContainText(
    "seasonal shift",
  );
  await snap("assistant");
  await p
    .locator('[data-ex^="cite:"]')
    .filter({ hasText: "climate-notes" })
    .first()
    .click();
  await expect(p.locator(".libPreview article")).toContainText(
    "seasonal shift",
  );
  await click("Question Bank");
  await click("Generate");
  await p.selectOption("dialog [name=mapping]", { label: "Climate / Monsoon" });
  await click("Generate drafts");
  await expect(p.locator("#work")).toContainText("Source extract");
  await click("Explorer");
  await click("Inspect");
  await click("Run validation");
  await click("Submit for review");
  await p.fill(
    "#actions [name=review]",
    "Compared with approved Monsoon reference",
  );
  await click("Approve question");
  await click("Publish");
  await expect(p.locator(".bank")).toContainText("Published");
  if (process.env.TEST_EMBEDDINGS === "1") {
    await click("Back to questions");
    await p.fill("[name=Query]", "What is a monsoon?");
    await click("Semantic search");
    await expect(p.locator("#semanticInfo")).toContainText("Semantic matches", {
      timeout: 150000,
    });
    await expect(p.locator(".bank tbody")).toContainText("Monsoon");
    await snap("question-semantic");
  }
  await click("Content Studio");
  for (const kind of ["Chapter notes", "Concept diagram"]) {
    await click("Create resource");
    await p.selectOption("dialog [name=mapping]", {
      label: "Climate / Monsoon",
    });
    await p.selectOption("dialog [name=kind]", kind);
    await click("Create draft");
    await click("Approve resource");
  }
  await expect(p.locator(".qdiagram svg")).toBeVisible();
  await snap("content-studio");
  for (const format of ["PPTX", "SVG"]) {
    const file = p.waitForEvent("download");
    await click("Download " + format);
    const path = await (await file).path();
    const data = await (await import("node:fs/promises")).readFile(path);
    expect(data.length).toBeGreaterThan(300);
    if (format === "PPTX") expect(data.subarray(0, 2).toString()).toBe("PK");
  }
  await p.setViewportSize({ width: 390, height: 840 });
  for(const name of ["Curricula & Syllabi","Knowledge Brain","Lesson Planning","Question Paper Studio","Source Library","Academic Search","Knowledge Graph","Question Bank"]){
    await p.locator(".toggle").click();
    await click(name);
    expect(
      await p.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(390);
  }
  expect(errors).toEqual([]);
  console.log("Workflow passed");
} finally {
  await browser.close();
  server.httpServer.close();
}
