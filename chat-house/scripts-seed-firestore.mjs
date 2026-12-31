// Seed Firestore from data/chathouse.json. Requires FIREBASE_SERVICE_ACCOUNT_JSON env.
import fs from 'node:fs';
if (!process.env.FIREBASE_SERVICE_ACCOUNT_JSON) { console.error('Set FIREBASE_SERVICE_ACCOUNT_JSON first'); process.exit(1); }
const { initializeApp, cert } = await import('firebase-admin/app');
const { getFirestore } = await import('firebase-admin/firestore');
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)) });
const data = JSON.parse(fs.readFileSync('data/chathouse.json', 'utf-8'));
const batch = getFirestore().batch();
for (const [k, v] of Object.entries(data)) {
  batch.set(getFirestore().collection('chathouse_state').doc(k), { json: JSON.stringify(v), updatedAt: new Date().toISOString() });
}
await batch.commit();
console.log('Seeded', Object.keys(data).length, 'keys into Firestore chathouse_state');
