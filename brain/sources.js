import { chunkPages } from "./chunk.js";
import { outline } from "../ingest.js";
export const kinds = [
  "Syllabus",
  "Textbook",
  "Reference book",
  "Faculty notes",
  "Prior examination",
  "Laboratory manual",
  "Assignment",
  "Original content",
];
export async function fingerprint(file) {
  if (!file.size || file.size > 15 * 1024 * 1024)
    throw Error("Choose a nonempty file up to 15 MB.");
  const ext = file.name.split(".").pop().toLowerCase();
  const raw = await file.arrayBuffer();
  const signature = new TextDecoder().decode(raw.slice(0, 5));
  if (
    !["pdf", "docx", "txt", "md"].includes(ext) ||
    (ext === "pdf" && signature !== "%PDF-") ||
    (ext === "docx" && !signature.startsWith("PK")) ||
    (["txt", "md"].includes(ext) && new Uint8Array(raw).includes(0))
  )
    throw Error("File content or type does not match a supported format.");
  return Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", raw)),
    (n) => n.toString(16).padStart(2, "0"),
  ).join("");
}
export function jobFor(s) {
  const {
    owner,
    version,
    scope,
    language,
    createdAt,
    hash,
    filename,
    createdBy,
  } = s;
  return {
    sourceId: s.id,
    owner,
    version,
    scope,
    language,
    createdAt,
    hash,
    filename,
    createdBy,
    status: "queued",
  };
}
export function newSource(course, fields, file, hash, cloud, scope) {
  if ((course.sources || []).some((x) => x.hash === hash))
    throw Error(
      "This exact file already exists in this course. Open Source Library to inspect it.",
    );
  const createdAt = new Date().toISOString();
  const {
    title,
    kind,
    language,
    author,
    publisher,
    edition,
    year,
    authorization,
  } = fields;
  if (!authorization) throw Error("Confirm usage rights first.");
  return {
    id: crypto.randomUUID(),
    kind,
    author,
    publisher,
    edition,
    year,
    language,
    authorization,
    name: title.trim() || file.name,
    filename: file.name,
    owner: cloud.owner || "local",
    createdBy: cloud.user?.uid || "local",
    scope,
    createdAt,
    hash,
    version: 1,
    status: "queued",
    units: [],
    approved: false,
    archived: !!cloud.user,
  };
}
export function reviewUnits(s, pages) {
  if (s.kind === "Syllabus")
    return outline(pages.map((p) => p.text).join("\n"));
  return [];
}
export async function localEvidence(s, pages) {
  if (pages.length > 200 || !pages.some((p) => p.text.trim()))
    throw Error(
      "Use a searchable document of up to 200 pages. OCR is unavailable.",
    );
  const chunks = await chunkPages(pages, jobFor(s));
  if (chunks.length > 240)
    throw Error(
      "Split this document into smaller sections (maximum 240 chunks).",
    );
  return { pages, chunks };
}
export async function cache(id, data) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open("academic-studio-evidence", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("sources");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(
        "sources",
        data === undefined ? "readonly" : "readwrite",
      );
      const store = tx.objectStore("sources");
      const request =
        data === undefined
          ? store.get(id)
          : data === null
            ? store.delete(id)
            : store.put(data, id);
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
export function summary(list) {
  return {
    files: list.length,
    awaiting: list.filter(
      (s) => !s.approved && (!s.status || s.status === "completed"),
    ).length,
    indexed: list.filter((s) => s.approved).length,
    chunks: list.reduce((n, s) => n + (s.chunkCount || 0), 0),
    processing: list.filter((s) => ["queued", "running"].includes(s.status))
      .length,
  };
}
