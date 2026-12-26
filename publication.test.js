import { initializeApp } from "firebase/app";
import {
  getAuth,
  connectAuthEmulator,
  signInAnonymously,
  signOut,
} from "firebase/auth";
import {
  getFirestore,
  connectFirestoreEmulator,
} from "firebase/firestore/lite";
import { getStorage, connectStorageEmulator } from "firebase/storage";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import {
  published,
  publish,
  saveDraft,
  draftOnce,
  request,
  inbox,
} from "./publication.js";
if (
  !process.env.FIREBASE_AUTH_EMULATOR_HOST ||
  !process.env.FIRESTORE_EMULATOR_HOST ||
  !process.env.FIREBASE_STORAGE_EMULATOR_HOST
)
  throw Error("Emulators required");
const require = createRequire(
  new URL("./functions/package.json", import.meta.url),
);
const admin = require("firebase-admin");
const projectId = "demo-studio";
admin.initializeApp({ projectId });
const app = initializeApp({
  projectId,
  apiKey: "demo",
  storageBucket: "demo-studio.appspot.com",
});
const auth = getAuth(app);
connectAuthEmulator(auth, "http://127.0.0.1:9099");
connectFirestoreEmulator(getFirestore(app), "127.0.0.1", 8080);
connectStorageEmulator(getStorage(app), "127.0.0.1", 9199);
const scope = JSON.stringify([
  "CBSE",
  "Class 10",
  "Maths",
  "Real Numbers",
  "HCF",
]);
const { user } = await signInAnonymously(auth);
const { savePack, savedPacks } = await import("./pack-cloud.js");
const { flagCorrection, corrections } = await import("./publication.js");
const cloud = { user, owner: "school" };
await savePack(cloud, { id: "week", settings: { edition: "Student" } });
assert.equal((await savedPacks(cloud))[0].id, "week");
await assert.rejects(flagCorrection(scope, 1, "Incorrect answer"));
await request(scope, "Worksheet", user.uid);
await assert.rejects(inbox());
await assert.rejects(draftOnce(scope, 4, async () => "blocked"));
await assert.rejects(saveDraft(scope, 1, "unapproved"));
const {chapterProgress,duplicateChapter} = await import("./publication.js");
assert.equal((await chapterProgress())[7].size,0);
await assert.rejects(duplicateChapter("text",scope));
const {doc,setDoc}=await import("firebase/firestore/lite");
await assert.rejects(setDoc(doc(getFirestore(),"chapterProgress","7-aa"),{ids:["fake"]}));
await assert.rejects(publish(scope, 1, "unapproved", 0));
const { submitEdit, edits, decideEdit, currentResource } = await import("./publication.js");
const author = initializeApp(app.options, "author");
const authorAuth = getAuth(author);
connectAuthEmulator(authorAuth, "http://127.0.0.1:9099");
const writer = (await signInAnonymously(authorAuth)).user;
const { addDoc, collection } = await import("firebase/firestore/lite");
const writerDb = getFirestore(author);
connectFirestoreEmulator(writerDb, "127.0.0.1", 8080);
await assert.rejects(submitEdit(writer.uid, scope, 2, "forged", 0));
const own = await submitEdit(user.uid, scope, 2, "slides", 0);
assert.equal((await edits(user.uid)).length, 1);
await assert.rejects(edits());
await assert.rejects(decideEdit(own.id, false));
await assert.rejects(requirePrivate());
async function requirePrivate() {
  const { getDoc, doc } = await import("firebase/firestore/lite");
  return getDoc(doc(writerDb, own.path));
}
await require("firebase-admin/auth")
  .getAuth()
  .setCustomUserClaims(user.uid, { academicPublisher: true });
await user.getIdToken(true);
assert.equal((await inbox())[0].type, "Worksheet");
await flagCorrection(scope, 1, "Incorrect answer");
assert.equal((await corrections(scope))[1], "Incorrect answer");
await draftOnce(scope, 21, async () => "Reference");
assert.equal((await published(scope, true))[21].body, "Reference");
const separate = scope + "-reuse";
let generated = 0;
async function prepare() {
  generated++;
  return "Synthetic practice";
}
await Promise.all([
  draftOnce(separate, 4, prepare),
  draftOnce(separate, 4, prepare),
]);
await draftOnce(separate, 4, prepare);
assert.equal(generated, 1);
assert.equal((await published(separate, true))[4].body, "Synthetic practice");
await saveDraft(scope, 1, "worksheet draft");
assert.equal((await published(scope, true))[1].body, "worksheet draft");
assert.deepEqual(await published(scope), {});
await assert.rejects(decideEdit(own.id, false));
const { serverTimestamp } = await import("firebase/firestore/lite");
const propose = body => addDoc(collection(writerDb,"authorSubmissions"), {
  scope, uid: writer.uid, body, index: 22, base: 0, status:"pending", at: serverTimestamp()
});
const first = await propose("Example | One");
const stale = await propose("Example | Two");
assert.equal((await edits()).length, 3);
assert.equal(await currentResource(scope,22), undefined);
await decideEdit(first.id,true);
await assert.rejects(decideEdit(stale.id,true));
await decideEdit(stale.id,false,"Please revise");
await assert.rejects(decideEdit(stale.id,false));
assert.equal((await currentResource(scope,22)).body,"Example | One");
assert.equal((await edits()).length,1);
const chapter=JSON.stringify(["Schools","CBSE","Class 1","Mathematics","","Mango Treat",null]);
const other=JSON.stringify(["Schools","CBSE","Class 1","Mathematics","","Making 10",null]);
const sendChapter=(index,scope,body)=>addDoc(collection(writerDb,"authorSubmissions"),{
  scope,uid:writer.uid,body,index,base:0,status:"pending",at:serverTimestamp()
});
await assert.rejects(sendChapter(20,chapter,"unsupported"));
for(const index of [7,0,21])await assert.rejects(sendChapter(index,chapter,"Bypass peer review"));
await publish(scope, 1, "worksheet", 0);
assert.deepEqual(await corrections(scope), {});
assert.equal((await published(scope, true))[1], undefined);
await assert.rejects(publish(scope, 1, "stale", 0));
await publish(scope, 1, "revised", 1);
await signOut(auth);
await signInAnonymously(auth);
await assert.rejects(savedPacks(cloud));
await assert.rejects(savePack(cloud, { id: "week" }));
await assert.rejects(corrections(scope));
assert.equal((await published(scope))[1].version, 2);
await assert.rejects(published(scope, true));
await signOut(auth);
await assert.rejects(published(scope));
console.log(
  "Private review, requests, publisher access and version reuse passed",
);
process.exit(0);
