// Firestore persistence for Chat House (server-side, firebase-admin).
// Enabled when FIREBASE_SERVICE_ACCOUNT_JSON (full service-account JSON string)
// or GOOGLE_APPLICATION_CREDENTIALS (path to key file) is set.
// State is stored as one document per top-level collection key in the
// `chathouse_state` collection: { json: string, updatedAt: string }.
import fs from 'node:fs';

let firestore: any = null;
let initTried = false;

export function firestoreEnabled(): boolean {
  return Boolean(
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON || process.env.GOOGLE_APPLICATION_CREDENTIALS
  );
}

async function getFirestore(): Promise<any> {
  if (firestore) return firestore;
  if (initTried) return null;
  initTried = true;
  if (!firestoreEnabled()) return null;
  try {
    const { initializeApp, getApps, cert } = await import('firebase-admin/app');
    const { getFirestore: getFs } = await import('firebase-admin/firestore');
    if (!getApps().length) {
      const keyJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON
        ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)
        : JSON.parse(fs.readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS!, 'utf-8'));
      initializeApp({ credential: cert(keyJson) });
    }
    firestore = getFs();
    return firestore;
  } catch (err) {
    console.error('[Chat House] Firestore init failed, using local JSON:', err);
    return null;
  }
}

const COLLECTION = 'chathouse_state';

/** Load all state keys from Firestore. Returns null if unavailable/empty. */
export async function loadStateFromFirestore(): Promise<Record<string, any> | null> {
  const fsdb = await getFirestore();
  if (!fsdb) return null;
  try {
    const snap = await fsdb.collection(COLLECTION).get();
    if (snap.empty) return null;
    const out: Record<string, any> = {};
    snap.forEach((doc: any) => {
      const d = doc.data();
      if (d && typeof d.json === 'string') {
        try { out[doc.id] = JSON.parse(d.json); } catch { /* skip */ }
      }
    });
    return Object.keys(out).length ? out : null;
  } catch (err) {
    console.error('[Chat House] Firestore load failed:', err);
    return null;
  }
}

/** Write-through: persist every top-level key as its own document. */
export async function saveStateToFirestore(data: Record<string, any>): Promise<boolean> {
  const fsdb = await getFirestore();
  if (!fsdb) return false;
  try {
    const batch = fsdb.batch();
    const now = new Date().toISOString();
    for (const [key, value] of Object.entries(data)) {
      batch.set(fsdb.collection(COLLECTION).doc(key), {
        json: JSON.stringify(value),
        updatedAt: now,
      });
    }
    await batch.commit();
    return true;
  } catch (err) {
    console.error('[Chat House] Firestore save failed:', err);
    return false;
  }
}
