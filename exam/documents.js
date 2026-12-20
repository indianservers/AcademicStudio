import { display } from "../bank/model.js";
import { letter } from "./blueprint.js";
export const views = [
  "Student paper",
  "Answer key",
  "Marking scheme",
  "Model answers",
];
export const escape = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (ch) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        ch
      ],
  );
export function blocks(e, s, view) {
  if (!views.includes(view)) throw Error("Select an output.");
  const x = e.config,
    items = [];
  const add = (style, text, keep = false) =>
    items.push({ style, text: String(text), keep });
  const set = e.sets[s];
  add("school", x.institution, true);
  add("heading", x.title + " · " + x.year, true);
  add("heading", x.subject + " · " + x.grade + " · Set " + letter(s), true);
  add(
    "meta",
    x.code +
      "-" +
      letter(s) +
      " / v" +
      e.version +
      "     " +
      x.date +
      "     " +
      x.duration +
      " minutes     " +
      x.total +
      " marks",
    true,
  );
  add(
    "tag",
    view === views[0]
      ? "Name _____________________     Roll no. ______________"
      : "CONFIDENTIAL • " + view,
    true,
  );
  if (view === views[0]) add("instructions", x.instructions, true);
  let k = 0,
    num = 0;
  for (const r of e.rows) {
    if (x.numbering === "Per section") num = 0;
    add(
      "section",
      "Section " +
        r.section +
        "     " +
        r.take +
        " × " +
        r.marks +
        " = " +
        r.take * r.marks +
        " marks",
      true,
    );
    add(
      "instructions",
      [
        r.or
          ? "Choose one alternative per pair."
          : r.take < r.count
            ? "Answer " + r.take + " of " + r.count + "."
            : "Answer all questions.",
        r.instructions,
      ]
        .filter(Boolean)
        .join(" "),
      true,
    );
    for (let i = 0; i < r.count; i++) {
      num++;
      for (let j = 0; j <= (r.or ? 1 : 0); j++) {
        const q = set[k++],
          prefix = num + (r.or ? (j ? "b" : "a") : "") + ".  ";
        if (j) add("heading", "OR", true);
        if (view === views[0])
          add(
            "question",
            prefix + display(q) + "     [" + q.marks + "]",
            r.or && !j && q.text.length < 250,
          );
        if (view === views[1])
          add("question", prefix + q.answer + "     [" + q.marks + "]");
        if (view === views[2]) {
          add("question", prefix + q.text, true);
          const steps = q.rubric || [
            { points: q.marks, label: "Correct response: " + q.answer },
          ];
          steps.forEach((t, n) =>
            add("step", "[" + t.points + "]  " + t.label, n < steps.length - 1),
          );
        }
        if (view === views[3]) {
          add("question", prefix + q.text, true);
          add(
            "step",
            [q.solution, q.answer].filter(Boolean).join("   Answer: "),
            r.or && !j,
          );
        }
      }
    }
  }
  return items;
}
export function html(e, s, view) {
  return blocks(e, s, view)
    .map(
      (b) =>
        '<p class="' +
        b.style +
        (b.keep ? " keep" : "") +
        '">' +
        escape(b.text) +
        "</p>",
    )
    .join("");
}
export const font = (x) =>
  ["Arial", "Georgia", "Times New Roman"].includes(x.font) ? x.font : "Georgia";
export const pagesize = (x) => (x.paper === "Letter" ? "Letter" : "A4");
export function printHTML(x, body) {
  return (
    '<!doctype html><meta charset="utf-8"><title>Academic Studio</title><style>@page{size:' +
    pagesize(x) +
    ';margin:18mm;@bottom-center{content:"Page " counter(page) " of " counter(pages);font:10pt Arial}}body{font:' +
    Number(x.size) +
    "pt/1.25 " +
    font(x) +
    ";color:#171632;margin:0}p{margin:0 0 6pt;white-space:pre-wrap;overflow-wrap:anywhere;break-inside:avoid}.keep{break-after:avoid}.school,.heading,.tag,.section,.meta{text-align:center;font-weight:bold}.school{font-size:1.25em}.meta,.tag{font: bold .9em Arial;border-bottom:1px solid #889;padding-bottom:6pt}.section{border-block:1px solid #88a;padding:5pt;margin-top:12pt}.step{margin-left:18pt}.instructions{font-style:italic}</style>" +
    body
  );
}
export async function word(e, s, view) {
  const { Document, Packer, Paragraph, TextRun, Footer, PageNumber } =
    await import("docx");
  const x = e.config,
    letterPage = pagesize(x) === "Letter";
  const footer = new Footer({
    children: [
      new Paragraph({
        alignment: "center",
        children: [
          new TextRun({
            children: [
              x.code + "-" + letter(s) + "    •    ",
              PageNumber.CURRENT,
              " / ",
              PageNumber.TOTAL_PAGES,
            ],
          }),
        ],
      }),
    ],
  });
  const children = blocks(e, s, view).map((b) => {
    const center = ["school", "heading", "section", "meta", "tag"].includes(
      b.style,
    );
    return new Paragraph({
      alignment: center ? "center" : "left",
      keepNext: b.keep,
      keepLines: true,
      spacing: { after: 140, before: b.style === "section" ? 140 : 0 },
      shading: b.style === "section" ? { fill: "E9EAFE" } : undefined,
      children: b.text
        .split("\n")
        .map(
          (line, i) =>
            new TextRun({
              text: line,
              break: i ? 1 : 0,
              font: font(x),
              size: 2 * (x.size + (b.style === "school" ? 3 : 0)),
              bold: center,
              italics: b.style === "instructions",
            }),
        ),
    });
  });
  return Packer.toBlob(
    new Document({
      sections: [
        {
          properties: {
            page: {
              size: letterPage
                ? { width: 12240, height: 15840 }
                : { width: 11906, height: 16838 },
              margin: { top: 1020, bottom: 1020, left: 1020, right: 1020 },
            },
          },
          footers: { default: footer },
          children,
        },
      ],
    }),
  );
}
