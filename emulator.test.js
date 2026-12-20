import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator, signInAnonymously } from "firebase/auth";
import {
  getFirestore,
  connectFirestoreEmulator,
  updateDoc,
  deleteDoc,
  getDocs,
  collection,
  getDoc,
  setDoc,
  doc,
} from "firebase/firestore/lite";
import assert from "node:assert/strict";
async function client(name) {
  const app = initializeApp({ projectId: "demo-studio", apiKey: "demo" }, name);
  const auth = getAuth(app);
  connectAuthEmulator(auth, "http://127.0.0.1:9099");
  const db = getFirestore(app);
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  return { db, uid: (await signInAnonymously(auth)).user.uid };
}
const a = await client("owner"),
  b = await client("staff");
const root = (x) => doc(x.db, "studios", a.uid);
const member = (x) => doc(root(x), "members", b.uid);
const data = { body: "{}", revision: 1, split: true };
await setDoc(root(a), data);
await assert.rejects(getDoc(root(b)), { code: "permission-denied" });
await assert.rejects(setDoc(member(b), { role: "Editor" }), {
  code: "permission-denied",
});
await setDoc(member(a), { role: "Viewer" });
assert.equal((await getDoc(root(b))).data().revision, 1);
const staffDoc = (x) => doc(root(x), "staff", "answer");
await setDoc(staffDoc(a), { body: "private" });
await assert.rejects(getDoc(staffDoc(b)), { code: "permission-denied" });
await assert.rejects(getDocs(collection(root(b), "staff")), {
  code: "permission-denied",
});
data.revision++;
await assert.rejects(setDoc(root(b), data), { code: "permission-denied" });
await setDoc(member(a), { role: "Editor" });
await setDoc(root(b), data);
assert.equal((await getDoc(staffDoc(b))).data().body, "private");
await assert.rejects(setDoc(root(a), data), { code: "permission-denied" });
console.log("Firebase isolation, roles and conflicts passed");

const outsider = await client("other");
await assert.rejects(getDoc(staffDoc(outsider)), { code: "permission-denied" });
console.log("Staff bank permissions passed");
const job = (u, id = "source-1") => doc(root(u), "jobs", id);
const deny = (promise) =>
  assert.rejects(promise, { code: "permission-denied" });
const release = (x) => doc(root(x), "releases", "exam");
const schedule = {
  seal: "exam_1",
  recipient: b.uid,
  from: new Date(Date.now() + 60000),
  until: new Date(Date.now() + 120000),
  body: "student",
};
const seal = (x) => doc(root(x), "examSeals", "exam_1");
const archive = { digest: "a".repeat(64), body: "faculty" };
await deny(setDoc(release(a), schedule));
await deny(setDoc(seal(b), archive));
await setDoc(seal(a), archive);
await deny(setDoc(seal(a), archive));
await deny(deleteDoc(seal(a)));
await deny(getDoc(seal(outsider)));
console.log("Exam snapshot immutability and missing snapshot rejection passed");
await setDoc(release(a), schedule);
await deny(getDoc(release(b)));
await deny(setDoc(release(b), schedule));
await deny(getDocs(collection(root(b), "releases")));
schedule.from = new Date(Date.now() - 1000);
await setDoc(release(a), schedule);
assert.equal((await getDoc(release(b))).data().body, "student");
await deny(getDoc(release(outsider)));
await setDoc(release(a), { ...schedule, recipient: outsider.uid });
await deny(getDoc(release(b)));
await deny(getDoc(release(outsider)));
await deleteDoc(release(a));
await deny(getDoc(release(b)));
console.log(
  "Exam release membership, window, recipient, withdrawal and owner controls passed",
);
const attrs = {
  owner: a.uid,
  sourceId: "source-1",
  hash: "a".repeat(64),
  filename: "math.pdf",
  scope: "Math",
  language: "en",
  version: 1,
  createdBy: b.uid,
  createdAt: new Date().toISOString(),
  status: "queued",
};
for (const change of [
  { owner: b.uid },
  { hash: "bad" },
  { createdAt: "yesterday" },
  { status: "completed" },
  { version: 2 },
  { sourceId: "wrong" },
  { createdBy: a.uid },
  { results: 1 },
])
  await deny(setDoc(job(b), { ...attrs, ...change }));
await setDoc(job(b), attrs);
await setDoc(job(a, "owned"), {
  ...attrs,
  sourceId: "owned",
  createdBy: a.uid,
});
await deny(getDoc(job(outsider)));
await deny(
  setDoc(job(outsider, "no"), {
    ...attrs,
    sourceId: "no",
    createdBy: outsider.uid,
  }),
);
await deny(updateDoc(job(a), { status: "completed" }));
await deny(updateDoc(job(b), { status: "cancelled", hash: "0".repeat(64) }));
await updateDoc(job(b), { status: "cancelled" });
await updateDoc(job(a), { status: "queued" });
await deny(deleteDoc(job(a)));
await setDoc(member(a), { role: "Viewer" });
await deny(updateDoc(job(b), { status: "cancelled" }));
await deny(setDoc(job(b, "viewer"), { ...attrs, sourceId: "viewer" }));
assert.equal((await getDocs(collection(root(b), "jobs"))).size, 2);
for (const name of ["pages", "chunks"]) {
  const output = (u) => doc(job(u), name, "1");
  await deny(setDoc(output(a), { text: "fake" }));
  await deny(getDoc(output(outsider)));
  await getDoc(output(b));
  await getDocs(collection(job(b), name));
}
await deleteDoc(member(a));
await deny(getDoc(job(b)));
console.log(
  "Job isolation, creation, transitions, read-only results and revocation passed",
);
