# QUESTION PAPER STUDIO API

Import paperCandidates from bank/catalog.js. Supply a loaded, authorized course, an options object and the workspace access context. Options include chapter, topic, type, marks, level, language, bloom, query, grounded, collectionId, exclude (IDs), offset and limit (1–100). The result contains total and items with id, version, text, options, marks, type, language and minutes.

Example call: paperCandidates(course, { level: "Easy", marks: 2, grounded: true, limit: 20 }, cloud). Missing or stale collection pins fail. Use available(course) only in trusted faculty code for full records. These are in-process JavaScript functions. No public student HTTP endpoint or remote authorization layer is included.
