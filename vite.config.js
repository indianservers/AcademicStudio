import { loadEnv } from "vite";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export default ({ mode }) => ({
  optimizeDeps: { include: ["@huggingface/transformers"] },
  worker: { format: "es" },
  plugins: [
    {
      name: "academic-pages",
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          const path = req.url.split("?")[0];
          if (!path.startsWith("/subjects/")) return next();
          const html = (await import("./static-pages.js")).directoryHtml(path);
          if (!html) return next();
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          res.end(html);
        });
      },
      async writeBundle({ dir }) {
        const env = loadEnv(mode, process.cwd());
        const origin = new URL(
          env.VITE_SITE_URL || "https://academic-studio-2cc2b.web.app",
        ).origin;
        const template = await readFile(join(dir, "index.html"), "utf8");
        await (
          await import("./static-pages.js")
        ).generate(dir, template, origin);
      },
    },
  ],
});
