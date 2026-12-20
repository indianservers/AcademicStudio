import assert from "node:assert/strict";
import { initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth, signInAnonymously } from "firebase/auth";
import {
  getStorage,
  connectStorageEmulator,
  ref,
  uploadBytes,
} from "firebase/storage";
import {
  getFirestore,
  connectFirestoreEmulator,
  setDoc,
  doc,
  getDoc,
  getDocs,
  collection,
} from "firebase/firestore/lite";
import { initializeApp as admin } from "firebase-admin/app";
import { getFirestore as firestore } from "firebase-admin/firestore";
import { getStorage as storage } from "firebase-admin/storage";
import { runJob } from "./jobs.js";
import { chunkPages } from "./brain/chunk.js";
import {
  fingerprint,
  newSource,
  jobFor,
  reviewUnits,
} from "../brain/sources.js";
import { publish } from "../ingest.js";
for (const k of ["FIRESTORE_EMULATOR_HOST", "FIREBASE_STORAGE_EMULATOR_HOST"])
  assert.match(process.env[k] || "", /^(localhost|127\.0\.0\.1):\d+$/);
const config = {
  projectId: "demo-studio",
  storageBucket: "demo-studio.appspot.com",
};
const app = initializeApp({ ...config, apiKey: "demo" });
const auth = getAuth(app);
connectAuthEmulator(auth, "http://127.0.0.1:9099");
const { user } = await signInAnonymously(auth);
const owner = user.uid;
const db = getFirestore(app);
connectFirestoreEmulator(db, "127.0.0.1", 8080);
const bucket = getStorage(app);
connectStorageEmulator(bucket, "127.0.0.1", 9199);
const server = admin(config);
const file = new File(
  [
    "Unit I: Motion\nTopics: Distance, Speed\nLearning outcomes: Calculate speed",
  ],
  "physics.txt",
);
const source = newSource(
  {},
  {
    authorization: "Own work",
    kind: "Syllabus",
    title: "Motion",
    language: "English",
  },
  file,
  await fingerprint(file),
  { user, owner },
  "Physics",
);
const path = "studios/" + owner;
await uploadBytes(
  ref(bucket, path + "/" + source.id),
  new Uint8Array(await file.arrayBuffer()),
);
const job = doc(db, path + "/jobs/" + source.id);
await setDoc(job, jobFor(source));
const target = firestore(server).doc(job.path);
const queuedAt = (await target.get()).updateTime;
await runJob({
  ref: target,
  queuedAt,
  eventId: "test",
  bucket: storage(server).bucket(),
  chunkPages,
});
const result = (await getDoc(job)).data();
assert.equal(result.status, "completed", JSON.stringify(result));
const pages = (await getDocs(collection(job, "pages"))).docs.map((d) =>
  d.data(),
);
const chunks = await getDocs(collection(job, "chunks"));
assert.equal(chunks.size, result.chunkCount);
assert.ok(chunks.size > 0);
source.units = reviewUnits(source, pages);
assert.equal(publish(source, [], "2027-01-01")[0].name, "Motion");
console.log("Emulator upload, queue, worker, results and publication passed");
await firestore(server).terminate();
