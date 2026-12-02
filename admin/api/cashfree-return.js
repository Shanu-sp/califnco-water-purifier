export default async function handler(req, res) {
  const orderId = String(req.query.order_id || '');
  const clientId = process.env.CASHFREE_CLIENT_ID || '';
  const clientSecret = process.env.CASHFREE_CLIENT_SECRET || '';

  let orderStatus = 'UNKNOWN';
  if (orderId && clientId && clientSecret) {
    try {
      const cfRes = await fetch(`https://sandbox.cashfree.com/pg/orders/${encodeURIComponent(orderId)}`, {
        headers: {
          'x-api-version': '2023-08-01',
          'x-client-id': clientId,
          'x-client-secret': clientSecret,
        },
      });
      const data = await cfRes.json();
      orderStatus = data?.order_status || 'UNKNOWN';
    } catch {
      orderStatus = 'ERROR';
    }
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.status(200).send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Payment Status</title>
  <style>
    body { font-family: system-ui, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background: #f4f8fb; color: #0f172a; text-align: center; padding: 20px; }
    .card { background: #fff; padding: 24px; border-radius: 16px; box-shadow: 0 4px 20px rgba(0,0,0,0.08); max-width: 340px; width: 100%; }
  </style>
</head>
<body>
  <div class="card">
    <h3 style="margin:0 0 8px">${orderStatus === 'PAID' ? 'Payment Verified!' : 'Returning to App...'}</h3>
    <p style="font-size:13px;color:#64748b">Status: <strong>${orderStatus}</strong></p>
  </div>
  <script>
    const payload = ${JSON.stringify({ type: 'CASHFREE_RETURN', orderId, orderStatus })};
    if (window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(JSON.stringify(payload));
    }
  </script>
</body>
</html>`);
}
