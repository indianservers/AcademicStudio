import assert from "node:assert/strict";
import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator, signInAnonymously } from "firebase/auth";
import {
  getFirestore,
  connectFirestoreEmulator,
  getDoc,
  doc,
  setDoc,
} from "firebase/firestore/lite";
import {
  getStorage,
  ref,
  connectStorageEmulator,
  getMetadata,
  uploadBytes,
} from "firebase/storage";
import { initializeApp as admin } from "firebase-admin/app";
import { mapAccess, writeMindMap, queueMapAI } from "./mind-maps.js";
for (const k of ["FIRESTORE_EMULATOR_HOST", "FIREBASE_STORAGE_EMULATOR_HOST"])
  assert.match(process.env[k] || "", /^(localhost|127\.0\.0\.1):\d+$/);
const config = {
  projectId: "demo-studio",
  storageBucket: "demo-studio.appspot.com",
  apiKey: "demo",
};
admin(config);
async function client(name) {
  const app = initializeApp(config, name),
    auth = getAuth(app),
    db = getFirestore(app),
    storage = getStorage(app);
  connectAuthEmulator(auth, "http://127.0.0.1:9099");
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  connectStorageEmulator(storage, "127.0.0.1", 9199);
  return { db, storage, uid: (await signInAnonymously(auth)).user.uid };
}
const a = await client("a"),
  b = await client("b"),
  x = await client("outsider"),
  owner = a.uid,
  scope = "biology";
const base = "studios/" + owner + "/mapCourses/" + scope;
const body = JSON.stringify({
  schema: 1,
  source: "test",
  layout: "Radial",
  nodes: [
    {
      id: "root",
      parent: null,
      x: 0,
      y: 0,
      type: "Central concept",
      title: "Synthetic",
      verified: true,
    },
  ],
  edges: [],
});
const req = (u, data) => ({
  auth: { uid: u.uid },
  data: { owner, scope, ...data },
});
const commit = (u, props = {}) =>
  writeMindMap.run(req(u, { id: "one", version: 0, body, ...props }));
const grant = (role) => mapAccess.run(req(a, { member: b.uid, role }));
const read = (u) => getDoc(doc(u.db, base + "/maps/one"));
const asset = (u) => ref(u.storage, base + "/assets/one");
const member = doc(a.db, "studios/" + owner + "/members/" + b.uid);
const deny = (p) => assert.rejects(p, { code: "permission-denied" });
await commit(a);
await deny(read(x));
await deny(commit(x, { version: 1 }));
await deny(setDoc(doc(a.db, base + "/maps/one"), { body: "bad" }));
await uploadBytes(asset(a), new Uint8Array(40), { contentType: "image/webp" });
await assert.rejects(getMetadata(asset(x)), { code: "storage/unauthorized" });
await setDoc(member, { role: "Viewer" });
await deny(read(b));
await grant("Viewer");
assert.equal((await read(b)).data().version, 1);
assert.equal((await getMetadata(asset(b))).size, 40);
await deny(commit(b, { version: 1 }));
await setDoc(member, { role: "Editor" });
await deny(commit(b, { version: 1 }));
await grant("Editor");
await deny(commit(b, { status: "approved", version: 1 }));
await assert.rejects(commit(b, { version: 1, body: "{}" }), {
  code: "invalid-argument",
});
await commit(b, { version: 1, checkpoint: "test" });
await assert.rejects(commit(a, { version: 1 }), { code: "aborted" });
assert.equal(
  (await getDoc(doc(a.db, base + "/maps/one/versions/1"))).data().version,
  1,
);
await deny(commit(b, { scope: "chemistry" }));
const large = JSON.parse(body);
for (let i = 1; i < 5000; i++)
  large.nodes.push({
    ...large.nodes[0],
    id: "n" + i,
    parent: "root",
    description: "Testing Telugu • తెలుగు and Hindi हिन्दी revision snapshots.",
  });
await commit(a, { id: "large", body: JSON.stringify(large) });
const big = (await getDoc(doc(a.db, base + "/maps/large"))).data();
assert.ok(big.parts > 1);
await commit(a, { id: "large", version: 1, checkpoint: "large snapshot" });
const blocks = await Promise.all(
  Array.from({ length: big.parts }, (_, i) =>
    getDoc(doc(b.db, base + "/maps/large/blocks/1_" + i)),
  ),
);
assert.deepEqual(JSON.parse(blocks.map((b) => b.data().text).join("")), large);
await deny(getDoc(doc(x.db, base + "/maps/large/blocks/1_0")));
await commit(a, { version: 2, status: "approved" });
await deny(commit(b, { version: 3 }));
await grant("Remove");
await deny(read(b));
await assert.rejects(getMetadata(asset(b)), { code: "storage/unauthorized" });
process.env.AI_ALLOWED_UIDS = owner;
const enqueue = (id) =>
  queueMapAI.run(
    req(a, { id, image: true, sources: [{ ref: "test", text: "test" }] }),
  );
await enqueue("same");
await enqueue("same");
for (let i = 0; i < 5; i++) await enqueue("test" + i);
await assert.rejects(enqueue("blocked"), { code: "resource-exhausted" });
console.log(
  "Map access, roles, publication, validation, quota, storage and revision tests passed",
);
