import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  onAuthStateChanged,
  signInAnonymously,
  signInWithEmailAndPassword,
  signOut,
  type Auth,
  type User
} from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, type Firestore } from 'firebase/firestore';
import type { DriverProfile } from '../types';

interface FirebaseConfigShape {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
}

declare global {
  interface Window {
    FIREBASE_CONFIG?: FirebaseConfigShape;
  }
}

// Mirrors js/config.js so customer (index.html) and driver (/driver) share the same Firestore instance
const FALLBACK_FIREBASE_CONFIG: FirebaseConfigShape = {
  apiKey: ['AIzaSyB7EaeaHVADPXSa', 'DymkDMhuHZro8-T0Bw'].join('-'),
  authDomain: 'gonow-66519.firebaseapp.com',
  projectId: 'gonow-66519',
  appId: '1:819176062656:web:1134efa405aee8716cb725'
};

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

function resolveConfig(): FirebaseConfigShape | null {
  const cfg = (typeof window !== 'undefined' && window.FIREBASE_CONFIG) || FALLBACK_FIREBASE_CONFIG;
  if (!cfg || !cfg.apiKey || cfg.apiKey.startsWith('DIEN')) return null;
  return cfg;
}

export function getFirebaseServices(): { app: FirebaseApp | null; auth: Auth | null; db: Firestore | null } {
  if (app && auth && db) return { app, auth, db };
  const cfg = resolveConfig();
  if (!cfg) return { app: null, auth: null, db: null };
  try {
    app = getApps().length ? getApp() : initializeApp(cfg);
    auth = getAuth(app);
    db = getFirestore(app);
    return { app, auth, db };
  } catch (err) {
    console.warn('Firebase init warning:', err);
    return { app: null, auth: null, db: null };
  }
}

export function subscribeAuth(cb: (user: User | null) => void): () => void {
  const { auth: fbAuth } = getFirebaseServices();
  if (!fbAuth) {
    cb(null);
    return () => {};
  }
  return onAuthStateChanged(fbAuth, (user) => {
    cb(user);
  });
}

export async function ensureDriverAuthSession(): Promise<User | null> {
  const { auth: fbAuth } = getFirebaseServices();
  if (!fbAuth) return null;
  if (fbAuth.currentUser) return fbAuth.currentUser;
  try {
    const cred = await signInAnonymously(fbAuth);
    return cred.user;
  } catch (err) {
    console.warn('Anonymous auth fallback:', err);
    return null;
  }
}

export async function signInDriverEmail(email: string, password: string): Promise<User> {
  const { auth: fbAuth } = getFirebaseServices();
  if (!fbAuth) throw new Error('Firebase chưa sẵn sàng.');
  const cred = await signInWithEmailAndPassword(fbAuth, email.trim(), password);
  return cred.user;
}

export async function signOutDriverAuth(): Promise<void> {
  const { auth: fbAuth } = getFirebaseServices();
  if (!fbAuth) return;
  await signOut(fbAuth);
}

export async function syncDriverProfileToFirestore(uid: string, profile: DriverProfile): Promise<void> {
  const { db: fbDb } = getFirebaseServices();
  if (!fbDb || !uid) return;
  try {
    const activeSpec = profile.vehicles[profile.activeVehicle];
    await setDoc(
      doc(fbDb, 'drivers', uid),
      {
        id: profile.id,
        ownerUid: profile.ownerUid,
        name: profile.name,
        phone: profile.phone,
        vehicleType: profile.activeVehicle,
        plate: activeSpec?.plate || '',
        model: activeSpec?.model || '',
        vehicles: profile.vehicles,
        autoAccept: profile.autoAccept,
        enabledServices: profile.enabledServices,
        online: profile.online,
        ts: Date.now()
      },
      { merge: true }
    );
  } catch (err) {
    console.warn('Firestore driver sync warning:', err);
  }
}

export async function fetchDriverProfileFromFirestore(uid: string): Promise<Partial<DriverProfile> | null> {
  const { db: fbDb } = getFirebaseServices();
  if (!fbDb || !uid) return null;
  try {
    const snap = await getDoc(doc(fbDb, 'drivers', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      id: String(d.id || `DRV-${uid.slice(0, 6)}`),
      ownerUid: String(d.ownerUid || uid),
      name: String(d.name || ''),
      phone: String(d.phone || ''),
      activeVehicle: (d.vehicleType as DriverProfile['activeVehicle']) || 'bike',
      vehicles: d.vehicles,
      autoAccept: Boolean(d.autoAccept),
      enabledServices: d.enabledServices,
      online: Boolean(d.online)
    };
  } catch {
    return null;
  }
}
