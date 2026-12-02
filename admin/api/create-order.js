import crypto from 'node:crypto';
import { applyCors, getAdminServices, verifyBearerUser } from './_lib/firebaseAdmin.js';

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const decoded = await verifyBearerUser(req);
    const body = req.body || {};

    if (!Array.isArray(body.items) || body.items.length === 0) {
      return res.status(400).json({ error: 'Order must contain at least one item.' });
    }
    const addr = body.shippingAddress;
    if (!addr?.fullName || !addr?.phone || !addr?.street || !addr?.city || !addr?.pincode) {
      return res.status(400).json({ error: 'Complete shipping address is required.' });
    }

    const paymentMethod =
      body.paymentMethod === 'cashfree_sandbox'
        ? 'cashfree_sandbox'
        : body.paymentMethod === 'razorpay_test'
        ? 'razorpay_test'
        : 'cod';
    let paymentStatus = 'pending';
    let verifiedCashfreeAmount = null;

    if (paymentMethod === 'cashfree_sandbox') {
      const clientId = process.env.CASHFREE_CLIENT_ID || '';
      const clientSecret = process.env.CASHFREE_CLIENT_SECRET || '';
      if (!clientId || !clientSecret) {
        return res.status(500).json({ error: 'Cashfree sandbox credentials not configured.' });
      }
      if (!body.cashfreeOrderId) {
        return res.status(400).json({ error: 'Missing cashfreeOrderId for verification.' });
      }
      const cfRes = await fetch(
        `https://sandbox.cashfree.com/pg/orders/${encodeURIComponent(body.cashfreeOrderId)}`,
        {
          headers: {
            'x-api-version': '2023-08-01',
            'x-client-id': clientId,
            'x-client-secret': clientSecret,
          },
        }
      );
      const cfData = await cfRes.json();
      if (!cfRes.ok || cfData.order_status !== 'PAID') {
        return res.status(400).json({
          error: `Cashfree payment not completed (status: ${cfData?.order_status || 'UNKNOWN'}).`,
        });
      }
      verifiedCashfreeAmount = Number(cfData.order_amount);
      paymentStatus = 'paid';
    } else if (paymentMethod === 'razorpay_test') {
      const secret = process.env.RAZORPAY_KEY_SECRET || '';
      if (!secret) {
        return res.status(500).json({ error: 'Razorpay secret not configured on server.' });
      }
      if (!body.razorpayOrderId || !body.razorpayPaymentId || !body.razorpaySignature) {
        return res.status(400).json({ error: 'Missing Razorpay verification fields.' });
      }
      const expected = crypto
        .createHmac('sha256', secret)
        .update(`${body.razorpayOrderId}|${body.razorpayPaymentId}`)
        .digest('hex');

      const sigBuf = Buffer.from(body.razorpaySignature, 'utf8');
      const expBuf = Buffer.from(expected, 'utf8');
      if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
        return res.status(400).json({ error: 'Razorpay signature verification failed.' });
      }
      paymentStatus = 'paid';
    }

    const { adminDb, FieldValue } = getAdminServices();
    const orderNumber = `ORD-${Date.now().toString().slice(-6)}`;

    let expoPushToken;
    let totalAmount = 0;

    const orderRef = adminDb.collection('orders').doc();

    await adminDb.runTransaction(async (tx) => {
      const userRef = adminDb.collection('users').doc(decoded.uid);
      const userSnap = await tx.get(userRef);
      if (!userSnap.exists) {
        throw new Error('User profile does not exist.');
      }
      const user = userSnap.data();
      const isApprovedDealer = user.role === 'dealer' && user.dealerStatus === 'approved';
      expoPushToken = user.expoPushToken;

      // Aggregate quantities by productId so each product doc is read & updated once
      const qtyByProduct = new Map();
      for (const reqItem of body.items) {
        const qty = Math.floor(Number(reqItem.quantity));
        if (!reqItem.productId || qty <= 0) {
          throw new Error('Invalid item quantity.');
        }
        qtyByProduct.set(reqItem.productId, (qtyByProduct.get(reqItem.productId) || 0) + qty);
      }

      // Phase 1: Execute ALL Firestore transaction reads before ANY writes
      const productEntries = Array.from(qtyByProduct.entries());
      const productRefs = productEntries.map(([pid]) => adminDb.collection('products').doc(pid));
      const productSnaps = await Promise.all(productRefs.map((ref) => tx.get(ref)));

      const resolvedItems = [];
      const stockUpdates = [];
      for (let i = 0; i < productEntries.length; i++) {
        const [pid, qty] = productEntries[i];
        const prodRef = productRefs[i];
        const prodSnap = productSnaps[i];
        if (!prodSnap.exists) {
          throw new Error(`Product ${pid} not found.`);
        }
        const prod = prodSnap.data();
        const currentStock = Number(prod.stock || 0);
        if (!prod.isActive || currentStock < qty) {
          throw new Error(`Insufficient stock for ${prod.name}.`);
        }

        const unitPrice = isApprovedDealer ? Number(prod.wholesalePrice) : Number(prod.retailPrice);
        const lineTotal = unitPrice * qty;
        totalAmount += lineTotal;

        resolvedItems.push({
          productId: prodSnap.id,
          name: prod.name,
          imageUrl: prod.imageUrl,
          qty,
          unitPrice,
          lineTotal,
        });

        stockUpdates.push({ prodRef, nextStock: currentStock - qty });
      }

      if (verifiedCashfreeAmount !== null && Math.abs(verifiedCashfreeAmount - totalAmount) > 1) {
        throw new Error('Paid Cashfree amount does not match authoritative server total.');
      }

      // Phase 2: Execute ALL Firestore transaction writes after all reads
      for (const { prodRef, nextStock } of stockUpdates) {
        tx.update(prodRef, {
          stock: nextStock,
          updatedAt: FieldValue.serverTimestamp(),
        });
      }

      tx.set(orderRef, {
        orderNumber,
        userId: decoded.uid,
        userName: user.name || decoded.name || addr.fullName,
        userEmail: user.email || decoded.email || '',
        userRole: isApprovedDealer ? 'dealer' : 'customer',
        items: resolvedItems,
        totalAmount,
        shippingAddress: addr,
        paymentMethod,
        paymentStatus,
        ...(body.cashfreeOrderId ? { cashfreeOrderId: body.cashfreeOrderId } : {}),
        ...(body.razorpayOrderId ? { razorpayOrderId: body.razorpayOrderId } : {}),
        ...(body.razorpayPaymentId ? { razorpayPaymentId: body.razorpayPaymentId } : {}),
        orderStatus: 'placed',
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      const notifRef = adminDb.collection('notifications').doc();
      tx.set(notifRef, {
        userId: decoded.uid,
        title: `Order ${orderNumber} Placed`,
        body: `Your order of ₹${totalAmount.toLocaleString('en-IN')} (${paymentStatus.toUpperCase()}) has been received.`,
        type: 'order',
        read: false,
        createdAt: FieldValue.serverTimestamp(),
      });
    });

    if (expoPushToken && expoPushToken.startsWith('ExponentPushToken[')) {
      fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: expoPushToken,
          title: `Order ${orderNumber} Confirmed`,
          body: `Total ₹${totalAmount.toLocaleString('en-IN')} is now syncing with Califnco.`,
        }),
      }).catch(() => {});
    }

    const emailServiceId = process.env.EMAILJS_SERVICE_ID;
    const emailTemplateId = process.env.EMAILJS_TEMPLATE_ID;
    const emailPublicKey = process.env.EMAILJS_PUBLIC_KEY;
    const emailPrivateKey = process.env.EMAILJS_PRIVATE_KEY;
    if (emailServiceId && emailTemplateId && emailPublicKey && decoded.email) {
      fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: emailServiceId,
          template_id: emailTemplateId,
          user_id: emailPublicKey,
          ...(emailPrivateKey ? { accessToken: emailPrivateKey } : {}),
          template_params: {
            to_name: addr.fullName,
            to_email: decoded.email,
            order_number: orderNumber,
            total_amount: `₹${totalAmount.toLocaleString('en-IN')}`,
            payment_status: paymentStatus.toUpperCase(),
          },
        }),
      }).catch(() => {});
    }

    return res.status(200).json({
      orderId: orderRef.id,
      orderNumber,
      totalAmount,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Order creation failed';
    return res.status(400).json({ error: message });
  }
}
