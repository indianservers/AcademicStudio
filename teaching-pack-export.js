import { prepareBrand, wordBrand, markPDF } from "./pack-brand.js";
const canvas = document.createElement("canvas");
const ctx = canvas.getContext("2d");
function wrap(text, width, font) {
  ctx.font = font;
  const lines = [];
  for (const line of text.split("\n")) {
    let buffer = "";
    for (const word of line.split(/\s+/)) {
      const value = buffer ? buffer + " " + word : word;
      if (ctx.measureText(value).width <= width) {
        buffer = value;
        continue;
      }
      if (buffer) lines.push(buffer);
      buffer = "";
      for (const letter of word) {
        if (ctx.measureText(buffer + letter).width > width) {
          lines.push(buffer);
          buffer = "";
        }
        buffer += letter;
      }
    }
    lines.push(buffer);
  }
  return lines;
}
export function paginate(doc) {
  if (doc.topics) {
    const rows = doc.topics.flatMap(([title, ...list]) => {
      const lines = wrap([title, ...list].join("  ·  "), 595, "17px Arial");
      return Array.from({ length: Math.ceil(lines.length / 4) }, (_, i) =>
        lines.slice(i * 4, i * 4 + 4),
      );
    });
    return Array.from({ length: Math.ceil(rows.length / 7) }, (_, i) =>
      rows.slice(i * 7, i * 7 + 7),
    );
  }
  const pages = [];
  for (const part of doc.body.split(/\n+(?=Teacher guide\n)/)) {
    const lines = wrap(part, 680, "18px Arial");
    while (lines.length) pages.push(lines.splice(0, 31));
  }
  return pages;
}
function paint(doc, lines, number, school, chapter, subtitle) {
  const page = document.createElement("canvas");
  page.width = 1680;
  page.height = 2376;
  const g = page.getContext("2d");
  g.scale(2, 2);
  g.fillStyle = "white";
  g.fillRect(0, 0, 840, 1188);
  g.fillStyle = "#062056";
  g.fillRect(0, 0, 840, 145);
  g.fillStyle = "white";
  g.font = "bold 17px Arial";
  g.fillText(school || "Academic Studio", 70, 43, 700);
  g.font = "bold 32px Arial";
  g.fillText(doc.title, 70, 92, 700);
  g.fillStyle = "#cadeff";
  g.font = "16px Arial";
  g.fillText(subtitle, 70, 124, 700);
  g.fillStyle = "#104bc2";
  g.font = "bold 23px Arial";
  g.fillText(chapter, 70, 192, 700);
  if (doc.topics) {
    g.strokeStyle = "#4279bc";
    g.lineWidth = 3;
    lines.forEach((row, i) => {
      const y = 236 + i * 121;
      g.beginPath();
      g.moveTo(90, 212);
      g.lineTo(90, y + 48);
      g.lineTo(130, y + 48);
      g.stroke();
      g.fillStyle = i % 2 ? "#e7f9f4" : "#eaf1ff";
      g.fillRect(130, y, 640, 100);
      g.fillStyle = "#153460";
      g.font = "17px Arial";
      row.forEach((line, k) => g.fillText(line, 148, y + 26 + k * 21, 600));
    });
  } else {
    g.fillStyle = "#142a4b";
    g.font = "18px Arial";
    lines.forEach((line, i) => g.fillText(line, 72, 246 + i * 28, 690));
  }
  g.fillStyle = "#576b86";
  g.font = "15px Arial";
  g.fillText("Academic Studio    /    " + number, 70, 1140);
  return page;
}
export async function pdf(files, opts, chapter, subtitle) {
  const { jsPDF } = await import("jspdf");
  const out = new jsPDF({
    unit: "pt",
    format: "a4",
    orientation: files[0]?.plan ? "landscape" : "portrait",
    compress: true,
  });
  let n = 0;
  for (const doc of files) {
    if (doc.plan) {
      n = await (
        await import("./lesson-export.js")
      ).renderPlanPDF(out, doc.plan, n);
      continue;
    }
    for (const lines of paginate(doc)) {
      if (n) out.addPage("a4", "portrait");
      const canvas = paint(
        doc,
        lines,
        ++n,
        [opts.school, opts.brand?.heading].filter(Boolean).join(" · "),
        doc.chapter || chapter,
        subtitle,
      );
      out.addImage(
        canvas.toDataURL("image/jpeg", 0.93),
        "JPEG",
        0,
        0,
        595.28,
        841.89,
      );
      canvas.width = 0;
    }
  }
  markPDF(out, opts.brand, 1);
  return out.output("blob");
}
export async function office(doc, format, opts, chapter, subtitle) {
  const byline = [opts.school, chapter, subtitle].filter(Boolean).join("  ·  ");
  if (format === "DOCX") {
    if (doc.plan)
      return (await import("./lesson-export.js")).planWord(
        doc.plan,
        opts.brand,
      );
    const { Document, Paragraph, HeadingLevel, Packer } = await import("docx");
    const children = [
      new Paragraph({ text: doc.title, heading: HeadingLevel.TITLE }),
      new Paragraph({ text: byline, heading: HeadingLevel.SUBTITLE }),
      ...doc.body.split("\n").map(
        (text) =>
          new Paragraph({
            text,
            pageBreakBefore: text === "Teacher guide",
            spacing: { after: 130 },
          }),
      ),
    ];
    return Packer.toBlob(
      new Document({
        sections: [{ ...(await wordBrand(opts.brand)), children }],
      }),
    );
  }
  const { default: Deck } = await import("pptxgenjs");
  const deck = new Deck();
  deck.layout = "LAYOUT_WIDE";
  for (const section of doc.body.split(/\n\s*\n/)) {
    const slide = deck.addSlide();
    slide.background = { color: "F4F8FF" };
    if (opts.brand?.logo)
      slide.addImage({
        data: opts.brand.logo,
        x: 12.15,
        y: 0.28,
        w: 0.8,
        h: 0.8,
      });
    if (opts.brand?.qr)
      slide.addImage({
        data: opts.brand.qr,
        x: 11.94,
        y: 6.15,
        w: 1.17,
        h: 1.17,
        hyperlink: { url: opts.brand.link },
      });
    if (opts.brand?.heading)
      slide.addText(opts.brand.heading, {
        x: 0.65,
        y: 0.05,
        w: 11,
        h: 0.34,
        fontSize: 13,
        color: "3360A6",
        fit: "shrink",
      });
    slide.addText(chapter, {
      x: 0.65,
      y: 0.45,
      w: 11.35,
      h: 0.8,
      color: "092B65",
      fontSize: 32,
      bold: true,
      fit: "shrink",
    });
    slide.addText(section, {
      x: 0.65,
      y: 1.5,
      w: 12,
      h: 4.9,
      color: "152846",
      fontSize: 24,
      fit: "shrink",
      valign: "middle",
    });
    slide.addText(
      [byline, opts.brand?.teacher, opts.brand?.footer]
        .filter(Boolean)
        .join(" · "),
      {
        x: 0.65,
        y: 6.7,
        w: 11,
        h: 0.4,
        color: "3360A6",
        fontSize: 14,
        fit: "shrink",
      },
    );
  }
  return deck.write({ outputType: "blob" });
}
export async function downloadPack(files, opts, chapter, subtitle) {
  opts = { ...opts, brand: await prepareBrand(opts.profile) };
  let blob;
  if (opts.output === "pdf") blob = await pdf(files, opts, chapter, subtitle);
  else {
    const { default: Zip } = await import("jszip");
    const zip = new Zip();
    for (const doc of files)
      for (const format of doc.format.split(" / ")) {
        const file =
          format === "PDF"
            ? await pdf([doc], opts, chapter, subtitle)
            : await office(doc, format, opts, doc.chapter || chapter, subtitle);
        const folder = doc.folder
          ? doc.folder
              .replace(/[\\/:*?"<>|\x00-\x1f]/g, "-")
              .slice(0, 100)
              .trimEnd() + "/"
          : "";
        zip.file(folder + doc.title + "." + format.toLowerCase(), file);
      }
    blob = await zip.generateAsync({ type: "blob" });
  }
  const link = document.createElement("a");
  link.download =
    chapter.replace(/[\\/:*?"<>|]/g, "-").slice(0, 120) +
    " - Teaching Pack." +
    opts.output;
  link.href = URL.createObjectURL(blob);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
