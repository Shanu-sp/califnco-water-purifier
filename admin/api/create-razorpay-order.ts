import type { VercelRequest, VercelResponse } from '@vercel/node';
import { applyCors, getAdminServices, verifyBearerUser } from './_lib/firebaseAdmin.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const decoded = await verifyBearerUser(req);
    const keyId = process.env.RAZORPAY_KEY_ID || '';
    const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
    if (!keyId || !keySecret) {
      return res.status(500).json({ error: 'Razorpay test keys are not configured on server.' });
    }

    const body = req.body as { items?: { productId: string; quantity: number }[] };
    if (!Array.isArray(body?.items) || body.items.length === 0) {
      return res.status(400).json({ error: 'Cart items are required.' });
    }

    const { adminDb } = getAdminServices();
    const userSnap = await adminDb.collection('users').doc(decoded.uid).get();
    const userData = userSnap.data();
    const isApprovedDealer = userData?.role === 'dealer' && userData?.dealerStatus === 'approved';

    let totalInr = 0;
    for (const item of body.items) {
      const qty = Math.floor(Number(item.quantity));
      if (!item.productId || qty <= 0) {
        return res.status(400).json({ error: 'Invalid item quantity.' });
      }
      const prodSnap = await adminDb.collection('products').doc(item.productId).get();
      if (!prodSnap.exists) {
        return res.status(404).json({ error: `Product not found: ${item.productId}` });
      }
      const prod = prodSnap.data()!;
      if (!prod.isActive || Number(prod.stock) < qty) {
        return res.status(400).json({ error: `Insufficient stock for ${prod.name}` });
      }
      const unitPrice = isApprovedDealer ? Number(prod.wholesalePrice) : Number(prod.retailPrice);
      totalInr += unitPrice * qty;
    }

    const amountPaise = Math.round(totalInr * 100);
    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');

    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt: `calif_${Date.now()}`,
      }),
    });

    const rzpOrder = (await rzpRes.json()) as { id?: string; error?: { description?: string } };
    if (!rzpRes.ok || !rzpOrder.id) {
      return res.status(502).json({
        error: rzpOrder?.error?.description || 'Failed to create Razorpay test order.',
      });
    }

    return res.status(200).json({
      razorpayOrderId: rzpOrder.id,
      amountPaise,
      currency: 'INR',
      keyId,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server error';
    return res.status(401).json({ error: message });
  }
}
