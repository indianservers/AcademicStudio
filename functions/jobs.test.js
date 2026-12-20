import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { extract, runJob } from "./jobs.js";
import { chunkPages } from "../brain/chunk.js";
import { Document, Packer, Paragraph } from "docx";
const sha = (b) => createHash("sha256").update(b).digest("hex");
function fake() {
  const bytes = Buffer.from(
    "Chapter 1: Light\nTopics: Reflection\nLight reflects.",
  );
  const job = {
    filename: "lesson.md",
    hash: sha(bytes),
    version: 1,
    createdBy: "owner",
    owner: "owner",
    sourceId: "test",
    status: "queued",
    scope: "class 6",
    language: "en",
    createdAt: new Date().toISOString(),
  };
  const docs = new Map();
  const tx = {
    get: async () => ({ data: () => job, updateTime: 123 }),
    update: (_, patch) => Object.assign(job, patch),
    set: (key, v) => docs.set(key, v),
    delete: (key) => docs.delete(key),
  };
  const ref = {
    id: job.sourceId,
    parent: { parent: { id: job.owner } },
    firestore: { runTransaction: (f) => f(tx) },
    collection: (name) => ({ doc: (id) => name + "/" + id }),
  };
  const file = {
    getMetadata: async () => [{ size: bytes.length }],
    download: async () => [bytes],
  };
  const args = {
    bucket: {
      file: (path) => {
        assert.equal(path, "studios/owner/test");
        return file;
      },
    },
    ref,
    eventId: "abc",
    queuedAt: { isEqual: (v) => v === 123 },
    chunkPages,
    wait: async () => {},
  };
  return { job, docs, args, file };
}
test("commits actual chunk output and removes stale ordinals; suppresses duplicate event", async () => {
  const { job, docs, args } = fake();
  job.pageCount = 2;
  docs.set("pages/000002", {});
  await runJob(args);
  assert.equal(job.status, "completed");
  assert.equal(docs.get("pages/000001").page, null);
  assert.equal(docs.get("chunks/000001").owner, "owner");
  assert.equal(docs.size, job.chunkCount + 1);
  await runJob(args);
  assert.equal(job.attempts, 1);
});
test("cancellation during extraction prevents publish", async () => {
  const { job, docs, args } = fake();
  args.chunkPages = async (...a) => {
    job.status = "cancelled";
    return chunkPages(...a);
  };
  await runJob(args);
  assert.equal(job.status, "cancelled");
  assert.equal(docs.size, 0);
});
test("storage retry and digest failure", async () => {
  const { job, args, file } = fake();
  let calls = 0;
  const download = file.download;
  file.download = () => {
    if (!calls++) throw Error("transient");
    return download();
  };
  await runJob(args);
  assert.equal(calls, 2);
  assert.equal(job.status, "completed");
  job.status = "queued";
  job.hash = "incorrect";
  await runJob(args);
  assert.equal(job.status, "failed");
  assert.match(job.error, /hash mismatch/);
});
test("DOCX has no invented page number", async () => {
  const bytes = await Packer.toBuffer(
    new Document({
      sections: [{ children: [new Paragraph("Topic: Density")] }],
    }),
  );
  const [page] = await extract(bytes, {
    filename: "example.docx",
    hash: sha(bytes),
  });
  assert.equal(page.page, null);
  assert.match(page.text, /Density/);
});
test("PDF physical pages preserved", async () => {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>",
    ...[5, 6].map(
      (n) =>
        "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Resources << /Font << /F1 7 0 R >> >> /Contents " +
        n +
        " 0 R >>",
    ),
    ...["One", "Two"].map((n) => {
      const text = "BT /F1 12 Tf 20 100 Td (" + n + ") Tj ET";
      return (
        "<< /Length " + text.length + " >>\nstream\n" + text + "\nendstream"
      );
    }),
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let pdf = "%PDF-1.4\n",
    xref = "xref\n0 8\n0000000000 65535 f \n";
  objects.forEach((o, i) => {
    xref += String(pdf.length).padStart(10, "0") + " 00000 n \n";
    pdf += i + 1 + " 0 obj\n" + o + "\nendobj\n";
  });
  const bytes = Buffer.from(
    pdf +
      xref +
      "trailer\n<< /Root 1 0 R /Size 8 >>\nstartxref\n" +
      pdf.length +
      "\n%%EOF",
  );
  const pages = await extract(bytes, {
    filename: "example.pdf",
    hash: sha(bytes),
  });
  assert.deepEqual(
    pages.map((p) => [p.page, p.text.trim()]),
    [
      [1, "One"],
      [2, "Two"],
    ],
  );
});
