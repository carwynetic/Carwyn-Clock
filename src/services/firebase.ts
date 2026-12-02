import { FirebaseApp, deleteApp, getApps, initializeApp } from 'firebase/app';
import {
  Auth,
  GoogleAuthProvider,
  User,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { Firestore, doc, getDoc, getFirestore, setDoc } from 'firebase/firestore';
import { FirebaseConfig, GoogleUserProfile } from '../types';

let currentApp: FirebaseApp | null = null;
let currentAuth: Auth | null = null;
let currentDb: Firestore | null = null;

export function getEnvFirebaseConfig(): FirebaseConfig | null {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
  const authDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN;
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  if (!apiKey || !authDomain || !projectId) {
    return null;
  }
  return {
    apiKey,
    authDomain,
    projectId,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  };
}

export async function initFirebase(config: FirebaseConfig): Promise<{ auth: Auth; db: Firestore }> {
  const existing = getApps();
  if (existing.length > 0 && currentApp) {
    const sameProject = currentApp.options.projectId === config.projectId && currentApp.options.apiKey === config.apiKey;
    if (sameProject && currentAuth && currentDb) {
      return { auth: currentAuth, db: currentDb };
    }
    await Promise.all(existing.map((a) => deleteApp(a)));
  }

  currentApp = initializeApp(config);
  currentAuth = getAuth(currentApp);
  currentDb = getFirestore(currentApp);
  return { auth: currentAuth, db: currentDb };
}

export function subscribeAuth(
  auth: Auth,
  callback: (user: GoogleUserProfile | null) => void
): () => void {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (!user) {
      callback(null);
      return;
    }
    callback({
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      photoURL: user.photoURL,
    });
  });
}

export async function signInWithGoogle(auth: Auth): Promise<GoogleUserProfile> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return {
    uid: cred.user.uid,
    email: cred.user.email,
    displayName: cred.user.displayName,
    photoURL: cred.user.photoURL,
  };
}

export async function signOutGoogle(auth: Auth): Promise<void> {
  await signOut(auth);
}

export async function fetchRemoteLogs(
  db: Firestore,
  uid: string
): Promise<Record<string, number>> {
  const ref = doc(db, 'pomodoro_users', uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) return {};
  const data = snap.data();
  if (data && typeof data.logs === 'object' && data.logs !== null) {
    return data.logs as Record<string, number>;
  }
  return {};
}

export async function pushRemoteLogs(
  db: Firestore,
  uid: string,
  email: string | null,
  logs: Record<string, number>
): Promise<void> {
  const ref = doc(db, 'pomodoro_users', uid);
  await setDoc(
    ref,
    {
      email,
      logs,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
}
