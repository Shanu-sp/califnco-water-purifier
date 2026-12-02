import { applyCors, getAdminServices, verifyBearerUser } from './_lib/firebaseAdmin.js';

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const decoded = await verifyBearerUser(req);
    const clientId = process.env.CASHFREE_CLIENT_ID || '';
    const clientSecret = process.env.CASHFREE_CLIENT_SECRET || '';
    if (!clientId || !clientSecret) {
      return res.status(500).json({ error: 'Cashfree sandbox credentials are not configured on server.' });
    }

    const body = req.body || {};
    if (!Array.isArray(body.items) || body.items.length === 0) {
      return res.status(400).json({ error: 'Cart items are required.' });
    }

    const { adminDb } = getAdminServices();
    const userSnap = await adminDb.collection('users').doc(decoded.uid).get();
    const userData = userSnap.data() || {};
    const isApprovedDealer = userData.role === 'dealer' && userData.dealerStatus === 'approved';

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
      const prod = prodSnap.data();
      if (!prod.isActive || Number(prod.stock) < qty) {
        return res.status(400).json({ error: `Insufficient stock for ${prod.name}` });
      }
      const unitPrice = isApprovedDealer ? Number(prod.wholesalePrice) : Number(prod.retailPrice);
      totalInr += unitPrice * qty;
    }

    const host = req.headers.host || 'admin-sigma-six-8ohujn3yn2.vercel.app';
    const proto = host.includes('localhost') ? 'http' : 'https';
    const returnUrl = `${proto}://${host}/api/cashfree-return?order_id={order_id}`;

    const phone = String(body.phone || userData.phone || '9999999999').replace(/\D/g, '').slice(-10) || '9999999999';

    const cfRes = await fetch('https://sandbox.cashfree.com/pg/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-version': '2023-08-01',
        'x-client-id': clientId,
        'x-client-secret': clientSecret,
      },
      body: JSON.stringify({
        order_amount: Number(totalInr.toFixed(2)),
        order_currency: 'INR',
        customer_details: {
          customer_id: decoded.uid.slice(0, 40),
          customer_name: userData.name || decoded.name || 'Califnco Customer',
          customer_email: userData.email || decoded.email || 'customer@califnco.demo',
          customer_phone: phone,
        },
        order_meta: {
          return_url: returnUrl,
        },
      }),
    });

    const cfOrder = await cfRes.json();
    if (!cfRes.ok || !cfOrder.payment_session_id) {
      return res.status(502).json({
        error: cfOrder?.message || 'Failed to create Cashfree sandbox order.',
      });
    }

    return res.status(200).json({
      cfOrderId: cfOrder.order_id,
      paymentSessionId: cfOrder.payment_session_id,
      amountInr: totalInr,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server error';
    return res.status(401).json({ error: message });
  }
}
