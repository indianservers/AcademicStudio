import {
  arrayUnion,
  getFirestore,
  collection,
  doc,
  getDocs,
  addDoc,
  where,
  updateDoc,
  getDoc,
  setDoc,
  writeBatch,
  runTransaction,
  serverTimestamp,
  query,
  orderBy,
  limit,
} from "firebase/firestore/lite";
import { getStorage, ref, uploadString } from "firebase/storage";

async function digest(scope) {
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(scope),
  );
  const id = Array.from(new Uint8Array(hash), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
  return id;
}
async function shelf(scope) {
  return collection(getFirestore(), "academicLibrary", await digest(scope), "resources");
}
export async function chapterProgress() {
  const result = {0:new Set(),7:new Set(),21:new Set()};
  const buckets = await getDocs(collection(getFirestore(),"chapterProgress"));
  for (const bucket of buckets.docs) {
    const index = bucket.id.split("-")[0];
    for (const id of bucket.data().ids) result[index].add(id);
  }
  return result;
}
async function originalityRecord(body) {
  const text = body.normalize("NFKC").toLowerCase()
    .split("\n\nsource\n")[0].replace(/\p{N}+/gu,"#").replace(/\s+/gu," ").trim();
  return doc(getFirestore(),"chapterOriginals",await digest(text));
}
export async function duplicateChapter(body,scope) {
  const other = (await getDoc(await originalityRecord(body))).data()?.scope;
  return other && other !== scope ? other : null;
}
export async function published(scope, drafts = false) {
  const resources = await shelf(scope);
  const rows = await getDocs(
    drafts ? collection(resources.parent, "drafts") : resources,
  );
  return Object.fromEntries(rows.docs.map((d) => [d.id, d.data()]));
}
export async function saveDraft(scope, index, body) {
  const resources = await shelf(scope);
  await setDoc(doc(resources.parent, "drafts", String(index)), {
    body,
    at: serverTimestamp(),
  });
}
export async function corrections(scope){
 const rows=await getDocs(collection((await shelf(scope)).parent,"corrections"))
 return Object.fromEntries(rows.docs.map(row=>[row.id,row.data().reason]))
}
export async function flagCorrection(scope,index,reason){
 await setDoc(doc((await shelf(scope)).parent,"corrections",String(index)),{reason,at:serverTimestamp()})
}
const submissions = () => collection(getFirestore(), "authorSubmissions");

export function submitEdit(uid, scope, index, body, base) {
  return addDoc(submissions(), {
    uid, scope, index, body: body.trim(), base, status: "pending", at: serverTimestamp(),
  });
}
export async function edits(uid) {
  const filter = uid ? where("uid", "==", uid) : where("status", "==", "pending");
  const rows = await getDocs(query(submissions(), filter));
  return rows.docs.map(row => ({ ...row.data(), id: row.id }))
    .sort((a,b) => b.at.toMillis() - a.at.toMillis());
}
export async function currentResource(scope, index) {
  return (await getDoc(doc(await shelf(scope), String(index)))).data();
}
export async function decideEdit(id, approve, feedback = "") {
  const proposal = doc(submissions(), id);
  const row = (await getDoc(proposal)).data();
  if (row.status !== "pending") throw Error("Already reviewed.");
  const decision = { status: approve ? "approved" : "rejected", feedback, reviewed: serverTimestamp() };
  if (!approve) return updateDoc(proposal, decision);
  return publish(row.scope, row.index, row.body, row.base, {proposal, decision, uid: row.uid});
}
export async function publish(scope, index, body, previous, edit) {
  const target = doc(await shelf(scope), String(index));
  const version = previous + 1;
  const archive = target.path + "/" + crypto.randomUUID() + ".txt";
  await uploadString(ref(getStorage(), archive), body, "raw", {
    contentType: "text/plain",
  });
  const batch = writeBatch(getFirestore());
  const data = { body, version, archive, at: serverTimestamp() };
  if (edit && [0,7,21].includes(index) && scope.endsWith(",null]")) {
    const key = target.parent.parent.id.slice(0,20);
    batch.set(doc(getFirestore(),"chapterProgress",index+"-"+key.slice(0,2)),
      {ids:arrayUnion(key)},{merge:true});
    batch.set(await originalityRecord(body),{scope});
  }
  batch.set(target, data);
  if (edit) batch.update(edit.proposal, edit.decision);
  else batch.delete(doc(target.parent.parent, "drafts", String(index)));
  batch.delete(doc(target.parent.parent, "corrections", String(index)));
  batch.set(doc(target, "versions", String(version)), { ...data, scope, ...(edit ? {author: edit.uid, submission: edit.proposal.id} : {}) });
  await batch.commit();
}
export function request(scope, type, uid) {
  return addDoc(collection(getFirestore(), "resourceRequests"), {
    scope,
    type,
    uid,
    at: serverTimestamp(),
  });
}
export async function inbox() {
  return (
    await getDocs(
      query(
        collection(getFirestore(), "resourceRequests"),
        orderBy("at", "desc"),
        limit(50),
      ),
    )
  ).docs.map((d) => d.data());
}

// A short lease prevents two publisher sessions from paying for the same draft.
// The provider call is outside Firestore's retryable transaction.
export async function draftOnce(scope,index,produce) {
  const resources=await shelf(scope);
  const id=String(index);
  const live=doc(resources,id);
  const draft=doc(resources.parent,"drafts",id);
  const lease=doc(resources.parent,"generation",id);
  const token=crypto.randomUUID();
  const transaction=fn=>runTransaction(getFirestore(),fn);
  const taken=await transaction(async tx=>{
    const [published,pending,job]=await Promise.all([live,draft,lease].map(ref=>tx.get(ref)));
    if (published.exists() || pending.exists()) return false;
    if (job.exists() && Date.now()-job.data().at.toMillis()<300000) return false;
    tx.set(lease,{token,at:serverTimestamp()});
    return true;
  });
  if(!taken) return;
  try {
    const body=(await produce()).trim();
    if(!body || body.length>30000) throw Error("The draft is empty or exceeds the editorial limit.");
    return await transaction(async tx=>{
      const [published,pending,job]=await Promise.all([live,draft,lease].map(ref=>tx.get(ref)));
      if(job.data()?.token!==token) return;
      tx.delete(lease);
      if(published.exists() || pending.exists()) return;
      tx.set(draft,{body,at:serverTimestamp()});
      return body;
    });
  } catch(error) {
    await transaction(async tx=>{
      if((await tx.get(lease)).data()?.token===token) tx.delete(lease);
    }).catch(()=>{}); // An interrupted client leaves a lease that expires.
    throw error;
  }
}
