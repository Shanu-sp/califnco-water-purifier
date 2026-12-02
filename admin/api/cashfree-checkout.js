export default function handler(req, res) {
  const sessionId = String(req.query.session_id || '');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  if (!sessionId) {
    return res.status(400).send('<h3>Missing payment session_id</h3>');
  }

  return res.status(200).send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Califnco Cashfree Sandbox Checkout</title>
  <style>
    body { font-family: system-ui, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background: #f4f8fb; color: #0f172a; padding: 20px; text-align: center; }
    .card { background: #fff; padding: 24px; border-radius: 16px; box-shadow: 0 4px 20px rgba(0,0,0,0.08); max-width: 340px; width: 100%; }
    .badge { display: inline-block; background: #fef3c7; color: #b45309; font-weight: 700; font-size: 11px; padding: 4px 10px; border-radius: 99px; margin-bottom: 12px; }
    button { background: #0284c7; color: #fff; border: 0; padding: 12px 20px; border-radius: 10px; font-weight: 700; font-size: 15px; cursor: pointer; width: 100%; margin-top: 12px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">CASHFREE SANDBOX (TEST MODE • ₹0)</div>
    <h3 style="margin:0 0 8px">Launching Secure Test Checkout...</h3>
    <p style="font-size:13px;color:#64748b;margin:0 0 12px">Use Cashfree Sandbox test cards/UPI simulator. No real money is charged.</p>
    <button id="payBtn">Open Payment Window</button>
  </div>
  <script src="https://sdk.cashfree.com/js/v3/cashfree.js"></script>
  <script>
    const cashfree = Cashfree({ mode: "sandbox" });
    function startCheckout() {
      cashfree.checkout({
        paymentSessionId: ${JSON.stringify(sessionId)},
        redirectTarget: "_self"
      });
    }
    document.getElementById("payBtn").addEventListener("click", startCheckout);
    window.addEventListener("load", function() {
      setTimeout(startCheckout, 300);
    });
  </script>
</body>
</html>`);
}
