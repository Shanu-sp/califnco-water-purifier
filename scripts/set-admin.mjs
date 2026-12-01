import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(path.join(__dirname, '../admin/package.json'));
const { initializeApp, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

const SERVICE_ACCOUNT_PATH = path.join(__dirname, 'serviceAccountKey.json');

if (!fs.existsSync(SERVICE_ACCOUNT_PATH)) {
  console.error('❌ Missing scripts/serviceAccountKey.json');
  process.exit(1);
}

const emailArg = process.argv[2];
if (!emailArg) {
  console.error('Usage: node scripts/set-admin.mjs <user-email>');
  process.exit(1);
}

const serviceAccount = JSON.parse(fs.readFileSync(SERVICE_ACCOUNT_PATH, 'utf8'));
initializeApp({
  credential: cert(serviceAccount),
});

const auth = getAuth();
const db = getFirestore();

async function main() {
  const userRecord = await auth.getUserByEmail(emailArg);
  await auth.setCustomUserClaims(userRecord.uid, { role: 'admin' });
  await db.collection('users').doc(userRecord.uid).set(
    {
      uid: userRecord.uid,
      email: userRecord.email,
      name: userRecord.displayName || 'Califnco Admin',
      phone: userRecord.phoneNumber || '',
      role: 'admin',
      dealerStatus: 'none',
      updatedAt: FieldValue.serverTimestamp(),
      createdAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
  console.log(`✅ Granted admin role to ${emailArg} (uid: ${userRecord.uid})`);
}

main().catch((err) => {
  console.error('❌ Error setting admin:', err.message);
  process.exit(1);
});
