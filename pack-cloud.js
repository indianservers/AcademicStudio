import {
  getFirestore,
  collection,
  doc,
  setDoc,
  getDocs,
  serverTimestamp,
} from "firebase/firestore/lite";
const shelf = (cloud) =>
  collection(getFirestore(), "teacherPacks", cloud.user.uid, "saved");
export async function savePack(cloud, row) {
  const payload = JSON.stringify({ owner: cloud.owner, row });
  if (new Blob([payload]).size > 740000)
    throw Error(
      "Saved locally. Reduce the logo or edited text for cloud sync.",
    );
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(JSON.stringify([cloud.owner, row.id])),
  );
  const id = Array.from(new Uint8Array(hash), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
  await setDoc(doc(shelf(cloud), id), { payload, at: serverTimestamp() });
}
export async function savedPacks(cloud) {
  const data = await getDocs(shelf(cloud));
  return data.docs
    .map((d) => JSON.parse(d.data().payload))
    .filter((v) => v.owner === cloud.owner)
    .map((v) => v.row);
}
