import { createServer } from "vite";
import { chromium } from "@playwright/test";
import { writeFile } from "node:fs/promises";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5184 },
});
await server.listen();
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  await page.goto(server.resolvedUrls.local[0]);
  const results = await page.evaluate(async () => {
    const { blank, make, arrange } = await import("/mind-mapping/graph.js");
    const { frame } = await import("/mind-mapping/ui.js");
    const { drawing } = await import("/mind-mapping/canvas.js");
    await import("/mind-mapping/style.css");
    const results = [];
    const frameDone = () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
    for (const size of [25, 100, 250, 1000, 5000]) {
      const host = document.createElement("div");
      host.className = "mm";
      document.body.append(host);
      frame(host, { grade: "10", subject: "Test" }, ["Radial"]);
      const g = blank("Synthetic");
      for (let i = 1; i < size; i++)
        g.nodes.push(make("Concept " + i, g.nodes[Math.floor((i - 1) / 5)].id));
      const state = { g, selected: new Set() },
        engine = drawing(host, state, {});
      let t = performance.now();
      arrange(g, "Radial", true);
      const layout = performance.now() - t;
      t = performance.now();
      engine.fit();
      await frameDone();
      const render = performance.now() - t;
      const times = [];
      for (let i = 0; i < 8; i++) {
        t = performance.now();
        engine.zoom(i % 2 ? 0.9 : 1.1);
        await frameDone();
        times.push(performance.now() - t);
      }
      const avg = times.reduce((a, b) => a + b, 0) / times.length;
      results.push(
        [
          size,
          layout,
          render,
          avg,
          Math.max(...times),
          host.querySelectorAll(".mm-dot").length,
        ].map((x) => Number(x.toFixed(1))),
      );
      engine.dispose();
      host.remove();
    }
    return results;
  });
  console.table(results);
  await writeFile(
    "mind-mapping/measurements.json",
    JSON.stringify(
      {
        browser: browser.version(),
        columns: [
          "nodes",
          "layoutMs",
          "fitThroughTwoFramesMs",
          "meanZoomThroughTwoFramesMs",
          "maxZoomThroughTwoFramesMs",
          "compactNodes",
        ],
        results,
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
  await server.close();
}
