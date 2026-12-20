import * as pdf from "pdfjs-dist";
import url from "pdfjs-dist/build/pdf.worker.mjs?url";

pdf.GlobalWorkerOptions.workerSrc = url;
export async function extractPdf(file) {
  const task = pdf.getDocument({
    data: await file.arrayBuffer(),
    isEvalSupported: false,
  });
  const pages = [];
  let size = 0;
  try {
    const doc = await task.promise;
    if (doc.numPages > 200) throw Error("Limit documents to 200 pages.");
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const items = (await page.getTextContent()).items;
      const text =
        items.map((t) => (t.str || "") + (t.hasEOL ? "\n" : " ")).join("") +
        "\n";
      pages.push({ page: n, text });
      size += text.length;
      if (size > 150000) throw Error("Split this document into smaller files.");
    }
    return pages;
  } finally {
    await task.destroy();
  }
}
