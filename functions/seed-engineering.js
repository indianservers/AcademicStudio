import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { collections, validate } from "../catalog/data.js";
import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
validate();
const emulator = process.env.FIRESTORE_EMULATOR_HOST;
const live = process.argv.includes("--live");
if ((live && emulator) || (!live && !emulator))
  throw Error(
    "Use an emulator or explicitly select --live with no emulator configured.",
  );
const projectId = live ? "academic-studio-2cc2b" : "demo-studio";
const db = getFirestore(
  initializeApp({
    projectId,
    ...(live ? { credential: applicationDefault() } : {}),
  }),
);
const version = createHash("sha256")
  .update(JSON.stringify(collections))
  .digest("hex")
  .slice(0, 20);
const root = db.collection("engineeringCatalog").doc(version);
console.log(projectId, root.path);
try {
  for (const [name, rows] of Object.entries(collections)) {
    let inserted = 0;
    for (let i = 0; i < rows.length; i += 250) {
      const group = rows.slice(i, i + 250);
      const refs = group.map((r) => root.collection(name).doc(r.id));
      const old = await db.getAll(...refs);
      const batch = db.batch();
      let changed = false;
      old.forEach((s, j) => {
        if (!s.exists) {
          batch.create(refs[j], group[j]);
          inserted++;
          changed = true;
        } else if (!isDeepStrictEqual(s.data(), group[j]))
          throw Error("Existing version differs: " + refs[j].path);
      });
      if (changed) await batch.commit();
      const written = changed ? await db.getAll(...refs) : old;
      if (!written.every((v, j) => isDeepStrictEqual(v.data(), group[j])))
        throw Error("Readback failed for " + name);
    }
    console.log(name, rows.length, "verified,", inserted, "added");
  }
  const manifest = {
    version,
    counts: Object.fromEntries(
      Object.entries(collections).map(([k, v]) => [k, v.length]),
    ),
  };
  const old = await root.get();
  if (!old.exists) await root.create(manifest);
  if (!isDeepStrictEqual((await root.get()).data(), manifest))
    throw Error("Manifest mismatch");
  console.log("Catalogue verified", version);
} finally {
  await db.terminate();
}
