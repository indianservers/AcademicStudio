# QUESTION BANK ARCHITECTURE

The Question Bank opens inside the selected course. bank/ui.js coordinates browser authoring, bank/service.js manages versions and coverage, and bank/verify.js checks transitions. The existing paper and worksheet engines receive available(course). bank/content.js shares the same approved Brain dependencies.

Local work uses browser storage. Signed-in work uses cloud.js and the staff split described in QUESTION_DATA_MODEL.md. A Vercel function handles optional model calls. No additional always-on service is required. The UI paginates locally and still loads the full staff collection. This is a pilot architecture. Large institutions need indexed server queries, incremental reads and durable queues before rollout.
