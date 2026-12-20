import { field, modal } from "./ui.js";
import { esc, path, bounds } from "./canvas.js";
import { subset, index, dimensions } from "./graph.js";
import { plot } from "./plots.js";
function download(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
async function dataURL(url) {
  const blob = await (await fetch(url)).blob();
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}
export async function exportMap(g, n, repo, camera, view) {
  const d = await modal(
    "Export mind map",
    field("format", "Format", "PDF", [
      "PDF",
      "PNG",
      "SVG",
      "JSON",
      "Markdown",
      "OPML",
      "DOCX",
    ]) +
      field("scope", "Scope", "Entire map", [
        "Entire map",
        "Selected branch",
        "Viewport",
      ]) +
      field("images", "Illustrations", "Include", ["Include", "Hide"]) +
      field("details", "Descriptions", "Include", ["Include", "Hide"]) +
      field("background", "Background", "White", ["White", "Transparent"]) +
      field("paper", "Paper", "A4", ["A4", "A3"]) +
      field("orientation", "Orientation", "Landscape", [
        "Landscape",
        "Portrait",
      ]),
    "Download",
  );
  if (!d) return;
  const graph = structuredClone(g);
  if (d.scope === "Selected branch") {
    Object.assign(graph, subset(graph, [n.id]));
    const first = graph.nodes.find((v) => v.id === n.id);
    first.parent = null;
    graph.nodes = [first, ...graph.nodes.filter((v) => v !== first)];
    delete graph.view;
  }
  const name = graph.nodes[0].title
    .replace(/[^\p{L}\p{M}\d -]/gu, "_")
    .slice(0, 80);
  const save = (blob, ext = d.format.toLowerCase()) =>
    download(blob, name + "." + ext);
  for (const v of graph.nodes) {
    if (d.details === "Hide") delete v.description;
    if (d.images === "Hide") delete v.asset;
  }
  if (d.scope === "Viewport" && !["PDF", "SVG", "PNG"].includes(d.format))
    throw Error(
      "Viewport capture is available for PDF, SVG and PNG. Choose a branch or entire map for document formats.",
    );
  if (d.format === "JSON")
    return save(
      new Blob([JSON.stringify(graph, null, 2)], { type: "application/json" }),
    );
  const { children, by } = index(graph);
  if (["Markdown", "OPML", "DOCX"].includes(d.format)) {
    const outline = [],
      xml = [];
    function walk(v, depth) {
      outline.push({ v, depth });
      xml.push(
        `<outline text="${esc(v.title)}" _note="${esc(v.description)}">`,
      );
      for (const child of children.get(v.id) || []) walk(child, depth + 1);
      xml.push("</outline>");
    }
    walk(graph.nodes[0], 0);
    if (d.format === "OPML")
      return save(
        new Blob(
          [
            '<?xml version="1.0" encoding="UTF-8"?><opml version="2.0"><head><title>' +
              esc(name) +
              "</title></head><body>" +
              xml.join("") +
              "</body></opml>",
          ],
          { type: "application/xml" },
        ),
      );
    if (d.format === "Markdown")
      return save(
        new Blob(
          [
            outline
              .map(({ v, depth }) =>
                [
                  "#".repeat(Math.min(6, depth + 1)) + " " + v.title,
                  v.description,
                  v.source,
                ]
                  .filter(Boolean)
                  .join("\n\n"),
              )
              .join("\n\n"),
          ],
          { type: "text/markdown" },
        ),
        "md",
      );
    const { Document, Paragraph, Packer } = await import("docx");
    return save(
      await Packer.toBlob(
        new Document({
          sections: [
            {
              children: outline.flatMap(({ v, depth }) => [
                new Paragraph({
                  text: v.title,
                  heading: "Heading" + Math.min(6, depth + 1),
                }),
                new Paragraph(v.description || ""),
                new Paragraph(v.source || ""),
              ]),
            },
          ],
        }),
      ),
    );
  }
  const b = bounds(graph.nodes);
  let x = b.x - 32,
    y = b.y - 32,
    w = b.w + 64,
    h = b.h + 64;
  if (d.scope === "Viewport") {
    x = -camera.x / camera.k;
    y = -camera.y / camera.k;
    w = view.clientWidth / camera.k;
    h = view.clientHeight / camera.k;
  }
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(w)}" height="${Math.ceil(h)}" viewBox="${x} ${y} ${w} ${h}">`,
  ];
  if (d.background === "White")
    svg.push(
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="white"/>`,
    );
  for (const e of [
    ...graph.edges,
    ...graph.nodes
      .filter((v) => v.parent)
      .map((v) => ({ from: v.parent, to: v.id, color: v.color })),
  ]) {
    const a = by.get(e.from),
      b = by.get(e.to);
    svg.push(
      `<path d="${path(a, b, e.style)}" fill="none" stroke="${e.color || "#3461cb"}" stroke-width="3"/>`,
    );
    if (e.relation)
      svg.push(
        `<text x="${(a.x + b.x) / 2}" y="${(a.y + b.y) / 2}" text-anchor="middle">${esc(e.label || e.relation)}</text>`,
      );
  }
  const ctx = document.createElement("canvas").getContext("2d");
  for (const v of graph.nodes) {
    const art = d.images === "Include" ? plot(v) : "";
    const [width, height] = dimensions(v),
      l = v.x - width / 2,
      t = v.y - height / 2,
      iw = v.asset || art ? width * 0.36 : 0;
    svg.push(
      `<rect x="${l}" y="${t}" width="${width}" height="${height}" rx="16" fill="${v.background || "white"}" stroke="${v.color || "#275bec"}" stroke-width="2"/>`,
    );
    if (art)
      svg.push(
        art.replace(
          "<svg ",
          `<svg x="${l + 5}" y="${t + 5}" width="${iw}" height="${height - 10}" `,
        ),
      );
    if (v.asset)
      svg.push(
        `<image x="${l + 5}" y="${t + 5}" width="${iw}" height="${height - 10}" href="${await dataURL(await repo.asset(v.asset))}"/>`,
      );
    let size = 17,
      lines = [];
    do {
      lines = [];
      for (const [text, bold] of [
        [v.title, true],
        [v.description || "", false],
      ]) {
        ctx.font = (bold ? "bold " : "") + size + "px sans-serif";
        let line = "";
        for (const ch of text) {
          if (
            ch === "\n" ||
            ctx.measureText(line + ch).width > width - iw - 22
          ) {
            lines.push([line, bold]);
            line = "";
          }
          if (ch !== "\n") line += ch;
        }
        if (line) lines.push([line, bold]);
      }
      if (lines.length * size * 1.25 <= height - 12) break;
      size--;
    } while (size >= 8);
    if (size < 8)
      throw Error(
        "Too much text in " +
          v.title +
          ". Increase node dimensions or hide descriptions.",
      );
    lines.forEach(([line, bold], i) =>
      svg.push(
        `<text x="${l + iw + 10}" y="${v.y + (i - (lines.length - 1) / 2) * size * 1.25 + size * 0.35}" font-family="sans-serif" font-size="${size}" font-weight="${bold ? 700 : 400}">${esc(line)}</text>`,
      ),
    );
  }
  const blob = new Blob([...svg, "</svg>"], { type: "image/svg+xml" });
  if (d.format === "SVG") return save(blob);
  const img = new Image(),
    url = URL.createObjectURL(blob);
  img.src = url;
  try {
    await img.decode();
  } finally {
    URL.revokeObjectURL(url);
  }
  const canvas = document.createElement("canvas"),
    k = Math.min(3, 8000 / Math.max(w, h), Math.sqrt(24000000 / (w * h)));
  canvas.width = Math.ceil(w * k);
  canvas.height = Math.ceil(h * k);
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  if (d.format === "PNG")
    return save(await new Promise((resolve) => canvas.toBlob(resolve)));
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({
    orientation: d.orientation.toLowerCase(),
    format: d.paper.toLowerCase(),
  });
  const W = pdf.internal.pageSize.getWidth(),
    H = pdf.internal.pageSize.getHeight(),
    s = Math.min((W - 14) / w, (H - 14) / h);
  pdf.addImage(
    canvas,
    "PNG",
    (W - w * s) / 2,
    (H - h * s) / 2,
    w * s,
    h * s,
    undefined,
    "FAST",
  );
  save(pdf.output("blob"));
}
