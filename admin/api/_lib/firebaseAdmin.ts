import { cert, getApp, getApps, initializeApp, type ServiceAccount } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import type { VercelRequest, VercelResponse } from '@vercel/node';

function initFirebaseAdmin() {
  if (getApps().length > 0) return getApp();

  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!rawJson) {
    throw new Error('Missing FIREBASE_SERVICE_ACCOUNT_JSON environment variable.');
  }

  const serviceAccount = JSON.parse(rawJson) as ServiceAccount;
  return initializeApp({
    credential: cert(serviceAccount),
  });
}

export function getAdminServices() {
  const app = initFirebaseAdmin();
  return {
    adminAuth: getAuth(app),
    adminDb: getFirestore(app),
    FieldValue,
  };
}

export function applyCors(req: VercelRequest, res: VercelResponse): boolean {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return true;
  }
  return false;
}

export async function verifyBearerUser(req: VercelRequest) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    throw new Error('Missing Authorization Bearer token');
  }
  const { adminAuth } = getAdminServices();
  return adminAuth.verifyIdToken(token);
}
