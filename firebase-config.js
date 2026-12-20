const env = import.meta.env || {};
export const config = {
  apiKey:
    env.VITE_FIREBASE_API_KEY || "AIzaSyCQyCmpJDcgjttIf3Lk40-0AxmciSJ7L5w",
  authDomain:
    env.VITE_FIREBASE_AUTH_DOMAIN || "academic-studio-2cc2b.firebaseapp.com",
  projectId: env.VITE_FIREBASE_PROJECT_ID || "academic-studio-2cc2b",
  storageBucket:
    env.VITE_FIREBASE_STORAGE_BUCKET ||
    "academic-studio-2cc2b.firebasestorage.app",
  messagingSenderId: "835878702790",
  appId:
    env.VITE_FIREBASE_APP_ID || "1:835878702790:web:8cc42d32c42e32b68451c7",
  measurementId: env.VITE_FIREBASE_MEASUREMENT_ID || "G-GWXH39352J",
};
