import { preview } from "vite";
import { chromium, expect } from "@playwright/test";
const server = await preview({ preview: { host: "127.0.0.1" } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1450, height: 940 } });
  p.on("pageerror", console.error);
  await p.goto(server.resolvedUrls.local[0]);
  await p.locator(".metrics").waitFor();
  await p.evaluate(() => {
    const data = JSON.parse(
      localStorage.getItem("academic-studio-v1") || "null",
    );
    if (data) throw Error("Use a clean test profile");
    const chapter = (name, topics, outcome) => ({
      name,
      topics,
      outcome,
      date: "2027-06-01",
      done: 0,
      periods: 1,
      actual: 0,
    });
    const courses = [
      {
        subject: "Science",
        teacher: "Demo",
        section: "A",
        grade: "7",
        term: "1",
        segment: "School",
        chapters: [
          chapter(
            "Biology",
            "Photosynthesis",
            "Plants convert sunlight into stored chemical energy.",
          ),
          chapter("Geometry", "Triangle", "Compute the area of a triangle."),
        ],
        questions: [],
        lessons: [],
        papers: [],
        sheets: [],
      },
    ];
    localStorage.setItem(
      "academic-studio-v1",
      JSON.stringify({ courses, name: "Test", year: "2027", kind: "School" }),
    );
  });
  await p.reload();
  await p.getByRole("button", { name: "Academic Search", exact: true }).click();
  await p.locator("#ranking").selectOption("Semantic");
  await p.getByLabel("Academic query").fill("How do green leaves make food?");
  const start = Date.now();
  await p.getByRole("button", { name: "Find", exact: true }).click();
  await p
    .locator('[data-brain="stop"]')
    .waitFor({ state: "hidden", timeout: 150000 });
  console.log(
    await p.locator("[role=status]").innerText(),
    Date.now() - start,
    "ms",
  );
  await expect(p.locator("#matches .card").first()).toContainText(
    "Plants convert sunlight",
  );
  await p.screenshot({ path: "screenshots/semantic.png", fullPage: true });
  await p.locator("#ranking").selectOption("Hybrid");
  await p.getByLabel("Academic query").fill("photosynthesis energy");
  const hot = Date.now();
  await p.getByRole("button", { name: "Find", exact: true }).click();
  await expect(p.locator("[role=status]")).toContainText("Hybrid ranking");
  await expect(p.locator("#matches .card").first()).toContainText(
    "Photosynthesis",
  );
  console.log(
    "Production semantic and hybrid search passed. Warm hybrid search",
    Date.now() - hot,
    "ms",
  );
} finally {
  await browser.close();
  server.httpServer.close();
}
