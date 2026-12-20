import Papa from "papaparse";
import { solve } from "./verify.js";
import { student, display, levels, uid } from "./model.js";
export function instances(seed, count, bound = 10, kind = "Linear equation") {
  if (
    !Number.isInteger(count) ||
    count < 1 ||
    count > 30 ||
    !Number.isInteger(bound) ||
    bound < 2 ||
    bound > 1000 ||
    !Number.isSafeInteger(seed)
  )
    throw Error("Use an integer seed, 1–30 instances and a bound of 2–1000.");
  let x = seed >>> 0;
  const rand = () =>
    1 +
    Math.floor(
      ((x = (Math.imul(1664525, x) + 1013904223) >>> 0) / 4294967296) * bound,
    );
  const items = new Map();
  for (let i = 0; i < 1000 && items.size < count; i++) {
    const a = rand(),
      b = rand(),
      y = rand();
    const text =
      kind === "Percentage"
        ? "Calculate " + a + "% of " + b + "."
        : kind === "Mean"
          ? "Mean of " + a + ", " + b + ", " + y + "."
          : kind === "Simple interest"
            ? "Simple interest on " +
              a * 100 +
              " at " +
              b +
              "% for " +
              y +
              " years."
            : "Solve " + a + "x + " + b + " = " + (a * y + b) + ".";
    const answer = solve(text);
    items.set(text, {
      text,
      answer: answer.result,
      solution: answer.solution,
      parameters: { a, b, y, seed, bound, kind, solver: "exact-v1" },
    });
  }
  if (items.size < count)
    throw Error("Increase the bound to create more distinct questions.");
  return [...items.values()];
}
export function paperRows(pages) {
  const rows = [];
  let item;
  for (const page of pages) {
    for (const line of page.text.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:Q(?:uestion)?\.?\s*)?(\d{1,3})[.)\s:–-]+\s*(.+)/i,
      );
      if (m) {
        item = { text: m[2], number: m[1], page: page.page };
        rows.push(item);
      } else if (item && line.trim()) item.text += "\n" + line.trim();
    }
  }
  return rows.map((q) => ({
    ...q,
    text: q.text.replace(/\s*\[\d+\]\s*$/, ""),
    marks: +q.text.match(/\[(\d+)\]\s*$/)?.[1] || 1,
  }));
}
export async function readFile(file) {
  if (!file.size || file.size > 2097152) throw Error("Use a file under 2 MiB.");
  const ext = file.name.split(".").pop().toLowerCase();
  let rows = [];
  if (ext === "pdf")
    rows = paperRows(await (await import("../pdf.js")).extractPdf(file));
  else if (ext === "docx") {
    const mammoth = await import("mammoth/mammoth.browser.js");
    rows = paperRows([
      {
        page: null,
        text: (
          await mammoth.default.extractRawText({
            arrayBuffer: await file.arrayBuffer(),
          })
        ).value,
      },
    ]);
  } else if (ext === "txt")
    rows = paperRows([{ page: null, text: await file.text() }]);
  else if (ext === "json") rows = JSON.parse(await file.text());
  else if (ext === "csv") {
    const parsed = Papa.parse(await file.text(), {
      header: true,
      skipEmptyLines: true,
      delimiter: ",",
    });
    if (parsed.errors.length) throw Error(parsed.errors[0].message);
    rows = parsed.data;
  } else if (ext === "xlsx") {
    const Excel = (await import("exceljs")).default;
    const wb = new Excel.Workbook();
    await wb.xlsx.load(await file.arrayBuffer());
    const sheet = wb.worksheets[0];
    if (sheet.rowCount > 101 || sheet.columnCount > 40)
      throw Error("Split the worksheet into 100 rows and 40 columns or fewer.");
    const fields = sheet.getRow(1).values;
    sheet.eachRow((r, i) => {
      if (i > 1)
        rows.push(
          Object.fromEntries(
            fields.slice(1).map((name, k) => [name, r.getCell(k + 1).text]),
          ),
        );
    });
  } else throw Error("Use CSV, JSON, XLSX, PDF, DOCX or TXT.");
  return sanitize(rows);
}
export function sanitize(rows) {
  if (!Array.isArray(rows) || !rows.length || rows.length > 100)
    throw Error("Expected 1–100 records with text or numbered questions.");
  return rows.map((r, i) => {
    if (
      !r ||
      typeof r.text !== "string" ||
      !r.text.trim() ||
      r.text.length > 6000
    )
      throw Error("Invalid text at row " + (i + 1));
    const string = (k) => String(r[k] || "").slice(0, 6000);
    return {
      text: r.text.trim(),
      options: (Array.isArray(r.options)
        ? r.options
        : string("options").split("|")
      )
        .map((x) => String(x).trim())
        .filter(Boolean),
      type: string("type") || "Short answer",
      answer: string("answer"),
      solution: string("solution"),
      language: string("language") || "English",
      bloom: string("bloom") || "Understand",
      level: string("level") || levels[0],
      marks: Number(r.marks) || 1,
      minutes: Number(r.minutes) || 2,
      exam: string("exam"),
      sourcePage: Number(r.page) || null,
      number: string("number"),
    };
  });
}
export function exportRows(qs, teacher = false) {
  return qs.map((q) =>
    teacher
      ? {
          ...student(q),
          answer: q.answer,
          solution: q.solution,
          rubric: q.rubric,
          exam: q.exam,
          topic: q.topic,
          chapter: q.chapter,
          bloom: q.bloom,
          level: q.level,
        }
      : student(q),
  );
}
export async function exportFile(qs, kind, teacher) {
  const rows = exportRows(qs, teacher),
    flat = rows.map((r) => ({ ...r, options: r.options?.join("|") || "" }));
  if (kind === "JSON")
    return new Blob([JSON.stringify(rows, null, 2)], {
      type: "application/json",
    });
  if (kind === "CSV")
    return new Blob([Papa.unparse(flat, { escapeFormulae: true })], {
      type: "text/csv",
    });
  if (kind === "XLSX") {
    const Excel = (await import("exceljs")).default,
      book = new Excel.Workbook();
    const sheet = book.addWorksheet("Questions");
    sheet.columns = Object.keys(flat[0]).map((key) => ({
      key,
      header: key,
      width: 25,
    }));
    sheet.addRows(flat);
    sheet.getRow(1).font = { bold: true };
    return new Blob([await book.xlsx.writeBuffer()]);
  }
  const { Document, Packer, Paragraph } = await import("docx");
  return Packer.toBlob(
    new Document({
      sections: [
        {
          children: rows.flatMap((q, i) =>
            [
              i + 1 + ". " + display(q) + " [" + q.marks + "]",
              ...(teacher
                ? [q.answer, q.solution, q.rubric].filter(Boolean)
                : []),
              "",
            ].flatMap((t) => t.split("\n").map((text) => new Paragraph(text))),
          ),
        },
      ],
    }),
  );
}
