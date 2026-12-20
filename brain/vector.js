const models = {
  MiniLM: {
    id: "Xenova/all-MiniLM-L6-v2",
    revision: "751bff37182d3f1213fa05d7196b954e230abad9",
    dimensions: 384,
  },
};
export const model = import.meta.env.VITE_EMBEDDING_MODEL
  ? {
      id: import.meta.env.VITE_EMBEDDING_MODEL,
      revision: import.meta.env.VITE_EMBEDDING_REVISION,
      dimensions: Number(import.meta.env.VITE_EMBEDDING_DIMENSIONS),
    }
  : models.MiniLM;
let worker;
const cache = new Map();
let queue = Promise.resolve();
function embed(texts, progress) {
  const task = queue.then(
    () =>
      new Promise((resolve, reject) => {
        worker ??= new Worker(new URL("./vector.worker.js", import.meta.url), {
          type: "module",
        });
        const timer = setTimeout(
          () => fail("Embedding request timed out."),
          120000,
        );
        function fail(reason) {
          clearTimeout(timer);
          worker.terminate();
          worker = null;
          reject(Error(reason));
        }
        worker.onerror = (e) =>
          fail(e.message || "Cannot start embedding worker.");
        worker.onmessage = ({ data }) => {
          if (data.progress) return progress(data.progress);
          if (data.error) return fail(data.error);
          clearTimeout(timer);
          if (
            !Array.isArray(data.vectors) ||
            data.vectors.length !== texts.length ||
            data.vectors.some(
              (v) => v.length !== model.dimensions || !v.every(Number.isFinite),
            )
          )
            return fail("Unexpected embedding dimensions.");
          resolve(data.vectors);
        };
        worker.postMessage({ config: model, texts });
      }),
  );
  queue = task.catch(() => {});
  return task;
}
export async function rankVectors(docs, query, owner, progress, signal) {
  if (
    !/^[\w.-]+\/[\w.-]+$/.test(model.id) ||
    !/^\w{40}$/.test(model.revision || "") ||
    !Number.isInteger(model.dimensions) ||
    model.dimensions <= 0
  )
    throw Error("Check embedding model ID, pinned revision and dimensions.");
  if (docs.length > 500)
    throw Error(
      "Narrow the selection to 500 records before using semantic search.",
    );
  const texts = [
    query,
    ...docs.map((d) => [d.title, d.text.slice(0, 1200)].join("\n")),
  ];
  const keys = texts.map((t) =>
    JSON.stringify([owner, model.id, model.revision, model.dimensions, t]),
  );
  const vectors = [];
  for (let start = 0; start < texts.length; start += 8) {
    signal.throwIfAborted();
    const batch = keys.slice(start, start + 8);
    const missing = batch.flatMap((k, j) =>
      cache.has(k) ? [] : [texts[start + j]],
    );
    if (missing.length) {
      progress("Embedding " + (start + 1) + " of " + texts.length);
      const results = await embed(missing, progress);
      batch.forEach((key) => {
        if (!cache.has(key)) cache.set(key, results.shift());
      });
    }
    vectors.push(...batch.map((k) => cache.get(k)));
  }
  while (cache.size > 1200) cache.delete(cache.keys().next().value);
  const q = vectors.shift();
  return docs
    .map((d, i) => ({
      d,
      score: q.reduce((a, x, j) => a + x * vectors[i][j], 0),
    }))
    .filter((r) => r.score >= 0.22)
    .sort((a, b) => b.score - a.score);
}
