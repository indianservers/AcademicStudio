import { initializeApp } from "firebase-admin/app";
import { getStorage } from "firebase-admin/storage";
import { onDocumentWritten } from "firebase-functions/v2/firestore";
import { runJob } from "./jobs.js";
initializeApp();
export const processStudioSource = onDocumentWritten(
  {
    document: "studios/{owner}/jobs/{sourceId}",
    timeoutSeconds: 540,
    memory: "1GiB",
    concurrency: 1,
    maxInstances: 3,
    retry: true,
  },
  async (event) => {
    const job = event.data?.after;
    if (job?.data()?.status !== "queued") return;
    const { chunkPages } = await import("./brain/chunk.js");
    await runJob({
      ref: job.ref,
      queuedAt: job.updateTime,
      bucket: getStorage().bucket(),
      chunkPages,
      eventId: event.id,
    });
  },
);
export {mapAccess,writeMindMap,queueMapAI,processMindMap} from "./mind-maps.js";
export {editorCommunity} from "./community.js";
