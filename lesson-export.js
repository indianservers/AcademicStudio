import {
  pageHTML,
  sizePaper,
  planText,
  schoolLabel,
} from "./lesson-document.js";
import "./lesson-viewer.css";

export async function renderPlanPDF(out, plan, previous = 0) {
  const { default: capture } = await import("html2canvas");
  const { ctx, opts, pages } = plan;
  const host = document.createElement("div");
  host.style.cssText =
    "position:fixed;left:-2000px;top:0;width:856px;pointer-events:none;background:white";
  host.setAttribute("aria-hidden", "true");
  document.body.append(host);
  try {
    await document.fonts.ready;
    for (const page of pages) {
      host.innerHTML = pageHTML(page, ctx, opts);
      sizePaper(host.firstElementChild);
      const image = await capture(host.firstElementChild, {
        scale: 2,
        logging: false,
        backgroundColor: "#ffffff",
        ignoreElements: (el) =>
          el.parentElement === document.body && el !== host,
      });
      if (previous++) out.addPage("a4", "landscape");
      out.addImage(
        image.toDataURL("image/jpeg", 0.95),
        "JPEG",
        76,
        16,
        690,
        563,
      );
      image.width = 0;
    }
  } finally {
    host.remove();
  }
  return previous;
}

export async function planWord({ ctx, opts, pages },brand) {
  const stationery=brand?await (await import("./pack-brand.js")).wordBrand(brand):{}
  const {
    Document,
    Packer,
    Paragraph,
    TextRun,
    Table,
    TableRow,
    TableCell,
    WidthType,
    HeadingLevel,
    PageOrientation,
  } = await import("docx");
  const text = (value, bold = false) =>
    new Paragraph({
      spacing: { after: 70 },
      children: [new TextRun({ text: value, bold, size: 20, color: "122443" })],
    });
  const head = (value) =>
    new Paragraph({
      text: value,
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 100, after: 90 },
    });
  const sections = pages.map((page) => {
    const children = [];
    if (opts.header && opts.school) children.push(text(opts.school, true));
    children.push(
      new Paragraph({
        text: [page.title, page.date].filter(Boolean).join(" · "),
        heading: HeadingLevel.TITLE,
      }),
      text(
        [
          ctx.subject,
          ctx.grade,
          schoolLabel(ctx, opts) || ctx.chapter,
          opts.duration + " minutes",
        ]
          .filter(Boolean)
          .join(" · "),
        true,
      ),
    );
    if (page.rows) {
      for (const [label, items] of [
        ["Learning Objectives", page.objectives],
        ["Materials", page.materials],
      ])
        children.push(head(label), ...items.map((v) => text("• " + v)));
      children.push(
        head("Teaching Plan Timeline"),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            ["Time", "Stage", "Teacher Actions & Key Details"],
            ...page.rows,
          ].map(
            (row, i) =>
              new TableRow({
                children: row.map(
                  (v, j) =>
                    new TableCell({
                      width: {
                        size: [13, 20, 67][j],
                        type: WidthType.PERCENTAGE,
                      },
                      shading: { fill: i ? "FFFFFF" : "D9EAFB" },
                      margins: { top: 50, bottom: 50, left: 90, right: 90 },
                      children: [v].flat().map((t) => text(t, !i || j < 2)),
                    }),
                ),
              }),
          ),
        }),
      );
    } else
      for (const [label, ...values] of page.blocks)
        children.push(
          head(label),
          ...values.flatMap((v) => v.split("\n").map((line) => text(line))),
        );
    return {
      ...stationery,
      properties: {
        page: {
          size: { orientation: PageOrientation.LANDSCAPE },
          margin: { top: 600, bottom: 600, left: 850, right: 850 },
        },
      },
      children,
    };
  });
  return Packer.toBlob(new Document({ sections }));
}

export async function exportPlan(plan, format) {
  const { ctx, opts, pages } = plan;
  if (format === "pptx") {
    const { exportMaterial } = await import("./material-export.js");
    return exportMaterial(
      format,
      "Teaching plan · " + ctx.title,
      planText(pages, ctx, opts),
      ctx.subject,
    );
  }
  let blob;
  if (format === "docx") blob = await planWord(plan);
  else {
    const { jsPDF } = await import("jspdf");
    const out = new jsPDF({
      unit: "pt",
      format: "a4",
      orientation: "landscape",
      compress: true,
    });
    await renderPlanPDF(out, plan);
    blob = out.output("blob");
  }
  const url = URL.createObjectURL(blob);
  if (format === "print") {
    const frame = document.createElement("iframe");
    frame.style.cssText =
      "position:fixed;right:0;bottom:0;width:1px;height:1px;border:0";
    frame.onload = () => frame.contentWindow.print();
    frame.src = url;
    document.body.append(frame);
    setTimeout(() => frame.remove(), 120000);
  } else {
    const a = document.createElement("a");
    a.href = url;
    a.download =
      (ctx.title + " - Teaching plan")
        .replace(/[\\/:*?"<>|]/g, "-")
        .slice(0, 145) +
      "." +
      format;
    a.click();
  }
  setTimeout(() => URL.revokeObjectURL(url), 120000);
}
