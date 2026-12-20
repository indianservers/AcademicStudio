import { fileURLToPath } from "node:url";
import { createHash, randomUUID } from "node:crypto";
import yauzl from "yauzl";
import mammoth from "mammoth";
const limit = 15 * 1024 * 1024;
class Rejected extends Error {}
function requireValid(condition, message) {
  if (!condition) throw new Rejected(message);
}

async function checkArchive(buffer) {
  await new Promise((resolve, reject) => {
    yauzl.fromBuffer(buffer, { lazyEntries: true }, (error, zip) => {
      if (error) return reject(error);
      let total = 0;
      zip.on("error", reject);
      zip.on("entry", (entry) => {
        total += entry.uncompressedSize;
        if (total > 48 * 1024 * 1024 || zip.entryCount > 3000) {
          zip.close();
          reject(new Rejected("DOCX exceeds archive limits."));
        } else zip.readEntry();
      });
      zip.on("end", resolve);
      zip.readEntry();
    });
  });
}
export async function extract(bytes, job) {
  requireValid(
    bytes.length > 0 && bytes.length <= limit,
    "File must contain 1 byte to 15 MiB.",
  );
  requireValid(
    createHash("sha256").update(bytes).digest("hex") === job.hash,
    "Source hash mismatch.",
  );
  const ext = job.filename.split(".").pop().toLowerCase();
  const pages = [];
  let size = 0;
  function add(text, page = null) {
    size += text.length;
    requireValid(
      size <= 150000,
      "Split documents larger than 150,000 characters.",
    );
    pages.push({ text, page });
  }
  if (ext === "pdf") {
    requireValid(
      bytes.subarray(0, 5).toString() === "%PDF-",
      "Invalid PDF header.",
    );
    const pdf = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const task = pdf.getDocument({
      data: new Uint8Array(bytes),
      isEvalSupported: false,
      useSystemFonts: false,
      standardFontDataUrl: fileURLToPath(
        new URL(
          "../../standard_fonts/",
          import.meta.resolve("pdfjs-dist/legacy/build/pdf.mjs"),
        ),
      ).replaceAll("\\", "/"),
    });
    try {
      const doc = await task.promise;
      requireValid(doc.numPages <= 200, "Split PDFs over 200 pages.");
      for (let n = 1; n <= doc.numPages; n++) {
        const page = await doc.getPage(n);
        const { items } = await page.getTextContent();
        add(
          items.map((t) => (t.str || "") + (t.hasEOL ? "\n" : " ")).join(""),
          n,
        );
        page.cleanup();
      }
    } finally {
      await task.destroy();
    }
  } else if (ext === "docx") {
    await checkArchive(bytes);
    add((await mammoth.extractRawText({ buffer: bytes })).value);
  } else {
    requireValid(
      ["md", "txt"].includes(ext) && !bytes.includes(0),
      "Expected PDF, DOCX, TXT or MD.",
    );
    add(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  }
  requireValid(
    pages.some((p) => p.text.trim()),
    "No extractable text. OCR required.",
  );
  return pages;
}
const log = (job, message) => [
  ...(job.logs || []).slice(-19),
  { at: new Date().toISOString(), message },
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function runJob({
  ref,
  bucket,
  chunkPages,
  eventId,
  queuedAt,
  wait = sleep,
}) {
  const token = randomUUID();
  const owner = ref.parent.parent.id;
  const sourceId = ref.id;
  const tx = (fn) =>
    ref.firestore.runTransaction(async (t) => {
      const snap = await t.get(ref);
      const state = snap.data();
      if (!state) return;
      return fn(t, state, snap);
    });
  const job = await tx(async (t, j, snap) => {
    if (j.status === "running" && j.eventId === eventId) {
      if (Date.now() - j.startedMs < 560000) throw Error("Active job lease");
    } else if (j.status !== "queued" || !queuedAt.isEqual(snap.updateTime))
      return;
    const reject = (message) => {
      t.update(ref, {
        status: "failed",
        error: message,
        logs: log(j, message),
      });
    };
    if (
      j.owner !== owner ||
      j.sourceId !== sourceId ||
      !j.createdBy ||
      j.createdBy.includes("/")
    )
      return reject("Invalid job identity.");
    if (owner !== j.createdBy) {
      const member = await t.get(
        ref.parent.parent.collection("members").doc(j.createdBy),
      );
      if (member.data()?.role !== "Editor")
        return reject("Editor permission required.");
    }
    const attempts = (j.attempts || 0) + 1;
    if (attempts > 6)
      return reject("Attempt limit reached. Create a new upload.");
    t.update(ref, {
      attempts,
      startedMs: Date.now(),
      eventId,
      token,
      progress: 5,
      error: "",
      status: "running",
      logs: log(j, "Validating source"),
    });
    return j;
  });
  if (!job) return;
  const advance = (patch, msg, commit) =>
    tx((t, state) => {
      if (state.token !== token || state.status !== "running") return false;
      if (commit) commit(t, state);
      t.update(ref, { ...patch, logs: log(state, msg) });
      return true;
    });
  try {
    const file = bucket.file("studios/" + owner + "/" + sourceId);
    let bytes;
    for (let i = 0; i < 3; i++) {
      try {
        const [meta] = await file.getMetadata();
        requireValid(Number(meta.size) <= limit, "File exceeds 15 MiB.");
        [bytes] = await file.download({ start: 0, end: limit });
        break;
      } catch (err) {
        if (err instanceof Rejected || i === 2) throw err;
        if (!(await advance({}, "Retrying storage read"))) return;
        await wait(1000 * 2 ** i);
      }
    }
    if (!(await advance({ progress: 25 }, "Extracting pages"))) return;
    const pages = await extract(bytes, job);
    if (!(await advance({ progress: 65 }, "Building evidence chunks"))) return;
    const { version, language, scope, createdAt } = job;
    const chunks = await chunkPages(pages, {
      sourceId,
      owner,
      version,
      scope,
      language,
      createdAt,
    });
    requireValid(
      chunks.length > 0 && chunks.length <= 240,
      "Check content or split the source into fewer chunks.",
    );
    requireValid(
      Buffer.byteLength(JSON.stringify([pages, chunks])) < 6000000,
      "Split this document into smaller sources.",
    );
    await advance(
      {
        status: "completed",
        progress: 100,
        pageCount: pages.length,
        chunkCount: chunks.length,
        emptyPages: pages.filter((p) => !p.text.trim()).map((p) => p.page),
      },
      "Ready for review",
      (t, state) => {
        function replace(name, rows, oldCount) {
          const folder = ref.collection(name);
          for (let i = 0; i < Math.max(rows.length, oldCount || 0); i++) {
            const ordinal = i + 1;
            const target = folder.doc(String(ordinal).padStart(6, "0"));
            if (i < rows.length) t.set(target, { ...rows[i], ordinal });
            else t.delete(target);
          }
        }
        replace("pages", pages, state.pageCount);
        replace("chunks", chunks, state.chunkCount);
      },
    );
  } catch (err) {
    const message =
      err instanceof Rejected
        ? err.message
        : "Processing failed. Check source format and Storage access, then retry.";
    await advance({ status: "failed", error: message }, message);
  }
}
