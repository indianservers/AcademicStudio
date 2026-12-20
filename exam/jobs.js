import { eligible } from "./blueprint.js";
import { snapshot } from "./engine.js";
export function allocateJob(c, e, refresh) {
  const worker = new Worker(new URL("./solver.worker.js", import.meta.url), {
    type: "module",
  });
  const timeout = setTimeout(() => cancel(), 30000);
  let rejectJob;
  function cancel() {
    rejectJob(Error("Generation stopped. The original sets are unchanged."));
  }
  const result = new Promise((resolve, reject) => {
    rejectJob = reject;
    worker.onmessage = ({ data }) =>
      data.error ? reject(Error(data.error)) : resolve(data.sets);
    worker.onerror = (err) =>
      reject(Error(err.message || "Generation worker unavailable."));
    const course = {
      chapters: c.chapters,
      questions: eligible(c).map((q) => ({
        ...snapshot(q),
        owner: q.owner,
        status: q.status,
        approved: q.approved,
      })),
      sources: c.sources?.map(({ id, version, owner, approved }) => ({
        id,
        version,
        owner,
        approved,
      })),
      knowledge: c.knowledge?.map(
        ({ id, topic, chapter, owner, approved }) => ({
          id,
          topic,
          chapter,
          owner,
          approved,
        }),
      ),
    };
    worker.postMessage({
      course,
      exam: { rows: e.rows, sets: e.sets, config: e.config },
      refresh,
    });
  }).finally(() => {
    clearTimeout(timeout);
    worker.terminate();
  });
  return { result, cancel };
}
