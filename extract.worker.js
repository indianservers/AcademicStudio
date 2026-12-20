self.onmessage = async ({ data: file }) => {
  try {
    let text = "";
    if (/\.docx$/i.test(file.name)) {
      const mammoth = await import("mammoth/mammoth.browser.js");
      text = (
        await mammoth.default.extractRawText({
          arrayBuffer: await file.arrayBuffer(),
        })
      ).value;
    } else if (/\.(txt|md)$/i.test(file.name)) text = await file.text();
    else throw Error("Choose PDF, DOCX, TXT or Markdown.");
    if (text.length > 150000)
      throw Error("Split this document into smaller files.");
    self.postMessage({ pages: [{ page: null, text }] });
  } catch (e) {
    self.postMessage({ error: e.message });
  }
};
