import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  subjects,
  pages,
  pagePath,
  metadata,
  slug,
  shortId,
} from "./routes.js";
const escape = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const link = (path, label) =>
  `<a href="${encodeURI(path)}">${escape(label)}</a>`;
const groups = new Map();
for (const [path, x] of subjects) {
  const label = [
    x.segment,
    x.authority || x.board,
    /^\d+$/.test(x.grade) ? "Class " + x.grade : x.grade,
  ]
    .filter(Boolean)
    .join(" · ");
  if (!groups.has(label)) groups.set(label, []);
  groups.get(label).push([path, metadata(path).title]);
}
const directory = new Map();
const sections = [];
for (const [label, items] of [...groups].sort(([a], [b]) =>
  a.localeCompare(b),
)) {
  const path = "/subjects/" + slug(label) + "-" + shortId(label) + "/";
  sections.push([path, label]);
  directory.set(path, [label, items]);
}
directory.set("/subjects/", ["Subject directory", sections]);
export function directoryHtml(path) {
  const group = directory.get(path);
  if (!group) return;
  const [title, items] = group;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(title)} | Academic Studio</title><style>body{max-width:72rem;margin:auto;padding:2rem;font:1rem/1.6 system-ui;color:#191943}a{color:#1547ae}ul{columns:20rem;padding-left:1rem}li{break-inside:avoid;margin-bottom:.6rem}</style></head><body><nav>${link("/", "Academic Studio")} / ${link("/subjects/", "Subjects")}</nav><h1>${escape(title)}</h1><ul>${items.map((item) => "<li>" + link(...item) + "</li>").join("")}</ul></body></html>`;
}
export async function generate(out, template, origin) {
  const urls = [];
  async function write(path, html) {
    const folder = join(out, path);
    await mkdir(folder, { recursive: true });
    await writeFile(join(folder, "index.html"), html);
  }
  const paths = [
    "/",
    ...Object.keys(pages).map(pagePath),
    ...subjects.keys(),
    ...directory.keys(),
  ];
  async function worker() {
    while (paths.length) {
      const path = paths.pop();
      if (directory.has(path)) {
        await write(path, directoryHtml(path));
        continue;
      }
      const { title, description, index, list = [] } = metadata(path);
      const url = new URL(path, origin).href;
      if (index) urls.push("<url><loc>" + escape(url) + "</loc></url>");
      const name = escape(title) + " | Academic Studio";
      const desc = escape(description);
      const head = `<title>${name}</title>
      <meta name="description" content="${desc}">
      <meta name="robots" content="${index ? "index,follow" : "noindex,follow"}">
      <link rel="canonical" href="${url}">
      <meta property="og:title" content="${name}">
      <meta property="og:description" content="${desc}">
      <meta property="og:url" content="${url}">
      <meta property="og:type" content="website">
      <meta name="twitter:card" content="summary">`;
      const body = `<main><h1>${escape(title)}</h1><p>${desc}</p><ul>${list.map((item) => "<li>" + escape(item) + "</li>").join("")}</ul>${link("/subjects/", "Browse all subjects")}</main>`;
      await write(
        path,
        template
          .replace(/<title>.*?<\/title>/, () => head)
          .replace(/<main>.*?<\/main>/, () => body),
      );
    }
  }
  await Promise.all(Array.from({ length: 16 }, worker));
  await writeFile(
    join(out, "sitemap.xml"),
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      urls.sort().join("") +
      "</urlset>",
  );
  await writeFile(
    join(out, "robots.txt"),
    "User-agent: *\nAllow: /\nSitemap: " + origin + "/sitemap.xml\n",
  );
}
