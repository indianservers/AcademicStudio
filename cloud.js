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
  if (import.meta.env.VITE_MAP_APP_CHECK_SITE_KEY) {
    const {initializeAppCheck, ReCaptchaV3Provider} = await import("firebase/app-check");
    initializeAppCheck(app, {provider: new ReCaptchaV3Provider(import.meta.env.VITE_MAP_APP_CHECK_SITE_KEY), isTokenAutoRefreshEnabled: true});
  }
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
    async checkSeal(exam) {
      const seal = await getDoc(doc(root, "examSeals", exam.id + "_" + exam.version));
      if (!seal.exists() || seal.data().digest !== exam.digest)
        throw Error("Approved snapshot missing or changed. Reload before exporting.");
    },
    async scheduleExam(id, release, body) {
      await this.checkAccess();
      if (this.role !== "Owner") throw Error("Owner access required.");
      const ref = doc(root, "releases", id);
      if (!release) return deleteDoc(ref);
      return setDoc(ref, { seal: id + "_" + release.version, recipient: release.recipient, from: new Date(release.from),
        until: new Date(release.to), body: JSON.stringify(body) });
    },
    async readExam(id) {
      if (!/^[\w-]{1,100}$/.test(id)) throw Error("Enter the release ID.");
      return JSON.parse((await getDoc(doc(root, "releases", id))).data().body);
    },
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
    async ensureMapCourse(courseId, body) {
      const snap = await getDoc(root);
      const courses = JSON.parse(snap.data()?.body || '{"courses":[]}').courses;
      if (courses.some(c => c.bankId === courseId)) return;
      if (snap.exists()) throw Error("Save your course in Academic Studio before saving maps.");
      await this.write(body);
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
          if (key.startsWith("exams_")) {
            const exam = JSON.parse(value).r;
            const old = JSON.parse(previous.get(key) || "{}").r;
            if (exam.status === "Locked" && old?.status !== "Locked") {
              if (this.role !== "Owner" || old?.status !== "Approved" || old.digest !== exam.digest)
                throw Error("Reload the approved version before locking.");
              batch.set(doc(root,"examSeals",exam.id+"_"+exam.version),{
                digest:exam.digest, body:value,
              });
              writes++;
            }
          }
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
