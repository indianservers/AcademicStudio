import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { doc, getDoc, getFirestore, setDoc } from "firebase/firestore/lite";

export async function connect(config) {
  const app = initializeApp(config);
  const auth = getAuth(app);
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user)
    return { toggle: () => signInWithPopup(auth, new GoogleAuthProvider()) };

  const ref = doc(getFirestore(app), "studios", user.uid);
  return {
    user,
    token: () => user.getIdToken(),
    toggle: () => signOut(auth),
    read: async () => (await getDoc(ref)).data()?.body ?? "",
    write: (body) => setDoc(ref, { body }),
  };
}
