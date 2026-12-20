import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator, signInAnonymously } from "firebase/auth";
import {
  getFirestore,
  connectFirestoreEmulator,
  doc,
  setDoc,
  deleteDoc,
} from "firebase/firestore/lite";
import {
  getStorage,
  connectStorageEmulator,
  ref,
  uploadBytes,
  getMetadata,
  deleteObject,
  listAll,
} from "firebase/storage";
import assert from "node:assert/strict";
async function client(name) {
  const app = initializeApp(
    {
      projectId: "demo-studio",
      apiKey: "demo",
      storageBucket: "demo-studio.appspot.com",
    },
    name,
  );
  const auth = getAuth(app);
  connectAuthEmulator(auth, "http://127.0.0.1:9099");
  const db = getFirestore(app);
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  const storage = getStorage(app);
  connectStorageEmulator(storage, "127.0.0.1", 9199);
  return { db, storage, uid: (await signInAnonymously(auth)).user.uid };
}
const a = await client("owner"),
  b = await client("staff");
const member = doc(a.db, "studios", a.uid, "members", b.uid);
const file = (x, name = "test") =>
  ref(x.storage, "studios/" + a.uid + "/" + name);
const upload = (x, name, bytes = 10) =>
  uploadBytes(file(x, name), new Uint8Array(bytes));
const deny = (p) => assert.rejects(p, { code: "storage/unauthorized" });
await upload(a);
await deny(upload(a));
await deny(upload(a, "empty", 0));
await deny(upload(a, "bad.pdf"));
await deny(upload(a, "large", 15 * 1024 * 1024 + 1));
await deny(listAll(ref(a.storage, "studios/" + a.uid)));
await deny(getMetadata(file(b)));
await deny(upload(b, "other"));
await setDoc(member, { role: "Viewer" });
assert.equal((await getMetadata(file(b))).size, 10);
await deny(upload(b, "other"));
await setDoc(member, { role: "Editor" });
await upload(b, "other");
await deny(deleteObject(file(b, "other")));
await deleteDoc(member);
await deny(getMetadata(file(b, "other")));
await deleteObject(file(a, "other"));
await deleteObject(file(a));
console.log("Storage access and size checks passed");
