import { partition, hydrate } from "./bank/model.js";
import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  getDocs,
  collection,
  updateDoc,
  writeBatch,
} from "firebase/firestore/lite";
import { config } from "./firebase-config";
export async function connect() {
  const app = initializeApp(config),
    auth = getAuth(app);
  if (localStorage.getItem("analytics") === "yes") {
    import("firebase/analytics")
      .then(async (a) => {
        if (await a.isSupported()) a.getAnalytics(app);
      })
      .catch(console.warn);
  }
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user)
    return { toggle: () => signInWithPopup(auth, new GoogleAuthProvider()) };
  const db = getFirestore(app),
    owner = localStorage.getItem("team:" + user.uid) || user.uid;
  const root = doc(db, "studios", owner);
  const member = (id) => doc(root, "members", id);
  const job = (id) => doc(root, "jobs", id);
  let revision = 0,
    previous = new Map();
  const staff = collection(root, "staff");
  return {
    user,
    owner,
    token: () => user.getIdToken(),
    toggle: () => signOut(auth),
    join(id) {
      localStorage.setItem("team:" + user.uid, id);
      location.reload();
    },
    async checkAccess() {
      const snap = await getDoc(root);
      if ((snap.data()?.revision || 0) !== revision)
        throw Error("Workspace changed. Reload before searching.");
    },
    async read() {
      this.role =
        owner === user.uid
          ? "Owner"
          : (await getDoc(member(user.uid))).data()?.role;
      const data = (await getDoc(root)).data();
      revision = data?.revision || 0;
      if (!data?.split || this.role === "Viewer") return data?.body;
      const result = await getDocs(staff);
      previous = new Map(result.docs.map((d) => [d.id, d.data().body]));
      await this.checkAccess();
      return hydrate(data.body, previous);
    },
    async write(body) {
      const parts = partition(body);
      const batch = writeBatch(db);
      let writes = 1;
      batch.set(root, {
        body: parts.body,
        revision: revision + 1,
        split: true,
      });
      for (const [key, value] of parts.staff)
        if (previous.get(key) !== value) {
          batch.set(doc(staff, key), { body: value });
          writes++;
        }
      for (const key of previous.keys())
        if (!parts.staff.has(key)) {
          batch.delete(doc(staff, key));
          writes++;
        }
      if (writes > 450) throw Error("Batch exceeds 450 changes.");
      await batch.commit();
      previous = parts.staff;
      revision++;
    },
    grant: (id, role) =>
      role === "Remove" ? deleteDoc(member(id)) : setDoc(member(id), { role }),
    enqueue: (data) => setDoc(job(data.sourceId), data),
    job: async (id) => (await getDoc(job(id))).data(),
    status: (id, status) => updateDoc(job(id), { status }),
    async results(id, kind) {
      const snapshot = await getDocs(collection(job(id), kind));
      return snapshot.docs
        .map((d) => d.data())
        .sort((a, b) => a.ordinal - b.ordinal);
    },
    async store(id, file) {
      const { getStorage, ref, uploadBytes } = await import("firebase/storage");
      await uploadBytes(
        ref(getStorage(app), "studios/" + owner + "/" + id),
        file,
      );
    },
  };
}
