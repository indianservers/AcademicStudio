const encoder = new TextEncoder();
async function digest(value) {
  const bytes = await globalThis.crypto.subtle.digest(
    "SHA-256",
    encoder.encode(value),
  );
  return Array.from(new Uint8Array(bytes), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
const heading =
  /^(?:#{1,6}\s+|(?:unit|module|chapter|section|lesson)\s*(?:no\.?\s*)?(?:[ivxlcdm]+|\d+)\b|\d+(?:\.\d+)+\s+)/i;
const label =
  /^(definitions?|formulas?|equations?|(?:worked )?examples?|exercises?|(?:learning )?outcomes?|topics?|concepts?|tables?)\b/i;
const table = /\t|\|.*\|/;
const formula = /[=∫∑√±≈]/;
const tokens = (text) =>
  Array.from(text.matchAll(/[\p{L}\p{M}\p{N}]+|[^\s]/gu), (m) => m.index);

function* blocks(text) {
  let lines = [],
    kind = "";
  for (const raw of [...text.split(/\r\n?|\n/), ""]) {
    const line = raw.trim();
    const next = !line
      ? ""
      : heading.test(line)
        ? "heading"
        : table.test(line)
          ? "table"
          : label.exec(line)?.[1].toLowerCase() ||
            (formula.test(line) ? "equation" : "paragraph");
    if (
      lines.length &&
      (next !== kind || !["paragraph", "table"].includes(next))
    ) {
      yield { kind, text: lines.join("\n") };
      lines = [];
    }
    if (line) lines.push(line);
    kind = next;
  }
}

function* pieces(text, maxTokens, overlap) {
  const starts = tokens(text);
  for (let i = 0; i < starts.length;) {
    let end = Math.min(i + maxTokens, starts.length);
    if (end < starts.length) {
      // Prefer complete sentences or table rows when splitting a large block.
      for (
        let j = end;
        j > i + Math.max(overlap, Math.floor(maxTokens / 2));
        j--
      ) {
        if (
          /(?:[.!?。।]\s*|\n\s*)$/u.test(text.slice(starts[j - 1], starts[j]))
        ) {
          end = j;
          break;
        }
      }
    }
    yield {
      text: text.slice(starts[i], starts[end]).trim(),
      tokenCount: end - i,
    };
    if (end === starts.length) break;
    i = end - overlap;
  }
}

export async function chunkPages(pages, meta, options = {}) {
  const maxTokens = options.maxTokens ?? 320,
    overlap = options.overlap ?? Math.min(32, Math.floor(maxTokens / 10));
  if (
    !Number.isSafeInteger(maxTokens) ||
    maxTokens < 1 ||
    !Number.isSafeInteger(overlap) ||
    overlap < 0 ||
    overlap >= maxTokens
  )
    throw Error("Expected 0 <= overlap < maxTokens in whole tokens.");
  if (
    !Array.isArray(pages) ||
    !meta?.sourceId ||
    !meta.owner ||
    !meta.scope ||
    meta.version == null
  )
    throw Error("Missing source, owner, scope, version or pages.");
  const {
    sourceId,
    owner,
    scope,
    version,
    language = "und",
    createdAt = new Date().toISOString(),
  } = meta;
  const chunks = [];
  let section = "",
    topics = [],
    concepts = [];
  for (const { page, text } of pages) {
    if (
      typeof text !== "string" ||
      (page !== null && (!Number.isSafeInteger(page) || page < 1))
    )
      throw Error("Invalid text or page number.");
    for (const block of blocks(text)) {
      if (block.kind === "heading" && block.text.length <= 512) {
        section = block.text.replace(/^#+\s+/, "");
        topics = [];
        concepts = [];
      }
      const explicit = block.text.match(
        /^(topics?|concepts?)\s*[:–—-]\s*(.+)$/i,
      );
      if (explicit && explicit[2].length <= 1024) {
        const terms = [
          ...new Set(
            explicit[2]
              .split(/[,;]/)
              .map((t) => t.trim())
              .filter(Boolean),
          ),
        ];
        if (/^topic/i.test(explicit[1])) {
          topics = terms;
          concepts = [];
        } else concepts = terms;
      }
      for (const piece of pieces(block.text, maxTokens, overlap)) {
        if (chunks.length >= (options.maxChunks ?? 240))
          throw Error("Too many chunks. Split the source into smaller files.");
        const hash = await digest(piece.text);
        const id = await digest(
          JSON.stringify([
            owner,
            scope,
            sourceId,
            version,
            chunks.length,
            hash,
          ]),
        );
        chunks.push({
          id,
          sourceId,
          version,
          owner,
          scope,
          language,
          createdAt,
          section,
          pageStart: page,
          pageEnd: page,
          kind: block.kind,
          ...piece,
          topics: [...topics],
          concepts: [...concepts],
          hash,
          embeddingModelVersion: null,
          verificationStatus: "pending",
        });
      }
    }
  }
  return chunks;
}
