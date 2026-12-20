import { display } from "../bank/model.js";
import { diagrams, drawing, esc } from "../diagram-studio/library.js";
import { totals, cost } from "./model.js";
const count = (n, word) => n + " " + word + (n === 1 ? "" : "s");
export function pages(b, key) {
  const { minutes, total, questions, figures } = totals(b);
  const heading = [
    b.institution,
    b.grade,
    b.subject,
    key ? "Teacher answer key" : "Student workbook",
  ]
    .filter(Boolean)
    .join(" · ");
  const due = b.due ? "Due " + b.due : "";
  const result = [];
  const instructions = [
    ["meta", [b.date, due, b.teacher].filter(Boolean).join(" · ")],
    ["body", b.instructions],
  ];
  if (b.cover) {
    const lines = [
      ["meta", heading],
      ["title", b.title],
      ["sub", b.purpose],
      [
        "body",
        count(questions, "question") +
          " · " +
          count(figures, "diagram") +
          " · " +
          minutes +
          " min · " +
          count(total, "mark"),
      ],
      ...instructions,
    ];
    if (!key)
      lines.push([
        "body",
        "Name ___________________________   Roll no. __________",
      ]);
    lines.push(["sub", b.tracker ? "Contents & progress" : "Contents"]);
    b.sections.forEach((s, i) =>
      lines.push([
        "body",
        (b.tracker && !key ? "☐  " : "") +
          (i + 1) +
          ". " +
          s.title +
          "    ·    " +
          count(b.sets[i].length, "question") +
          " · " +
          count(s.figures.length, "diagram") +
          (b.tracker && !key ? "     Score ______" : ""),
      ]),
    );
    result.push(lines);
  }
  b.sections.forEach((s, i) => {
    const set = b.sets[i];
    const marks =
      set.reduce((n, q) => n + Number(q.marks), 0) +
      s.figures.length * b.figureMarks;
    const duration =
      set.reduce((n, q) => n + cost(q), 0) + s.figures.length * b.figureTime;
    const lines = [
      ["meta", heading],
      ["sub", b.title + "   /   " + (i + 1) + " of " + b.sections.length],
      ["title", s.title],
      ["meta", duration + " min · " + marks + " marks"],
    ];
    if (!b.cover) {
      lines.push(...instructions);
      if (!key)
        lines.push([
          "body",
          "Name ___________________________   Roll no. __________",
        ]);
    }
    if (b.outcomes && s.outcome)
      lines.push(["goal", "Learning goal · " + s.outcome]);
    if (s.notes) lines.push(["body", s.notes]);
    s.figures.forEach((id, j) => {
      const d = diagrams[id];
      lines.push(
        [
          "question",

          j + 1 + ". " + d.title + "   [" + b.figureMarks + " marks]",
        ],
        ["image", { d, key }],
        ["body", "Label parts 1–4. " + d.question],
      );
      if (key)
        lines.push([
          "key",
          d.parts.map((p, i) => i + 1 + ". " + p.label).join(" · ") +
            "\n" +
            d.answer,
        ]);
      else if (b.lines) lines.push(["lines", b.lines]);
    });
    for (const [j, q] of set.entries()) {
      lines.push([
        "question",
        s.figures.length +
          j +
          1 +
          ". " +
          display(q) +
          "   [" +
          q.marks +
          " marks]",
      ]);
      if (key)
        lines.push([
          "key",
          [q.answer, q.solution, q.rubric].filter(Boolean).join("\n"),
        ]);
      else if (b.lines) lines.push(["lines", b.lines]);
    }
    if (!key && b.reflection)
      lines.push(
        ["sub", "Self-check"],
        [
          "body",
          "☐ Confident    ☐ Need more practice    ☐ Ask for help\nOne idea I want to revisit",
        ],
        ["lines", 2],
      );
    result.push(lines);
  });
  return result;
}
export function preview(b, key) {
  return pages(b, key)
    .map(
      (lines) =>
        "<article>" +
        lines
          .map(([kind, value]) => {
            if (kind === "image")
              return (
                '<div class="wb-figure">' +
                drawing(value.d, key ? "Study" : "Worksheet") +
                "</div>"
              );
            if (kind === "lines")
              return (
                '<div class="wb-space">' +
                "<div></div>".repeat(Math.max(0, Math.min(12, value || 0))) +
                "</div>"
              );
            return '<div class="wb-' + kind + '">' + esc(value) + "</div>";
          })
          .join("") +
        "</article>",
    )
    .join("");
}
async function imageBytes(svg) {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 1440;
    canvas.height = 672;
    canvas.getContext("2d").drawImage(img, 0, 0);
    const png = await new Promise((resolve) => canvas.toBlob(resolve));
    return new Uint8Array(await png.arrayBuffer());
  } finally {
    URL.revokeObjectURL(url);
  }
}
export async function word(b, key) {
  const {
    Document,
    Paragraph,
    TextRun,
    Packer,
    ImageRun,
    HeadingLevel,
    Footer,
    PageNumber,
    AlignmentType,
  } = await import("docx");
  const children = [];
  for (const [i, lines] of pages(b, key).entries()) {
    for (const [j, [kind, value]] of lines.entries()) {
      if (kind === "image") {
        const data = await imageBytes(
          drawing(value.d, key ? "Study" : "Worksheet"),
        );
        children.push(
          new Paragraph({
            children: [
              new ImageRun({
                data,
                type: "png",
                transformation: { width: 570, height: 266 },
              }),
            ],
          }),
        );
      } else if (kind === "lines") {
        for (let k = 0; k < value; k++)
          children.push(
            new Paragraph({
              text: "________________________________________________________________",
              spacing: { before: 140 },
            }),
          );
      } else
        children.push(
          new Paragraph({
            pageBreakBefore: !!i && !j,
            keepNext: kind === "question" || kind === "title",
            heading:
              kind === "title"
                ? HeadingLevel.HEADING_1
                : kind === "sub"
                  ? HeadingLevel.HEADING_2
                  : undefined,
            spacing: { before: 120, after: 100 },
            children: String(value)
              .split("\n")
              .map(
                (line, index) =>
                  new TextRun({
                    text: line,
                    break: index ? 1 : 0,
                    bold: kind === "question",
                    color: kind === "key" ? "08765D" : undefined,
                  }),
              ),
          }),
        );
    }
  }
  return Packer.toBlob(
    new Document({
      sections: [
        {
          properties: {
            page: {
              margin: { left: 1000, right: 1000, top: 960, bottom: 960 },
            },
          },
          children,
          footers: {
            default: new Footer({
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      children: [
                        key ? "Teacher key · " : "Student copy · ",
                        PageNumber.CURRENT,
                      ],
                    }),
                  ],
                }),
              ],
            }),
          },
        },
      ],
    }),
  );
}
