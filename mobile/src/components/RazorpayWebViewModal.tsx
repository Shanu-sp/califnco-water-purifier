import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { ShieldCheck, X } from 'lucide-react-native';
import { useTheme } from '@/src/context/ThemeContext';
import { Spacing } from '@/src/constants/theme';

export interface RazorpaySuccessResult {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayWebViewModalProps {
  visible: boolean;
  keyId: string;
  orderId: string;
  amountPaise: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  onSuccess: (result: RazorpaySuccessResult) => void;
  onCancel: (reason?: string) => void;
}

export function RazorpayWebViewModal({
  visible,
  keyId,
  orderId,
  amountPaise,
  customerName,
  customerEmail,
  customerPhone,
  onSuccess,
  onCancel,
}: RazorpayWebViewModalProps) {
  const { colors } = useTheme();

  const checkoutHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    body { font-family: system-ui, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #F4F8FB; color: #0F172A; }
    .card { background: #fff; padding: 24px; border-radius: 14px; text-align: center; box-shadow: 0 4px 16px rgba(0,0,0,0.08); max-width: 320px; }
    .badge { display: inline-block; background: #FEF3C7; color: #B45309; font-weight: 700; font-size: 11px; padding: 4px 10px; border-radius: 99px; margin-bottom: 12px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">RAZORPAY TEST MODE (₹0)</div>
    <h3>Opening Secure Checkout...</h3>
    <p style="font-size:13px;color:#64748B;">Please complete the simulated payment.</p>
  </div>
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  <script>
    var options = {
      key: ${JSON.stringify(keyId)},
      amount: ${amountPaise},
      currency: "INR",
      name: "Califnco PureWater",
      description: "Test Mode Order Payment",
      order_id: ${JSON.stringify(orderId)},
      prefill: {
        name: ${JSON.stringify(customerName)},
        email: ${JSON.stringify(customerEmail)},
        contact: ${JSON.stringify(customerPhone)}
      },
      theme: { color: "#0284C7" },
      handler: function (response) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'SUCCESS', payload: response }));
      },
      modal: {
        ondismiss: function () {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'DISMISSED' }));
        }
      }
    };
    var rzp = new Razorpay(options);
    rzp.on('payment.failed', function (response) {
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'FAILED',
        reason: response.error && response.error.description ? response.error.description : 'Payment failed'
      }));
    });
    rzp.open();
  </script>
</body>
</html>`;

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data) as {
        type: 'SUCCESS' | 'DISMISSED' | 'FAILED';
        payload?: RazorpaySuccessResult;
        reason?: string;
      };
      if (msg.type === 'SUCCESS' && msg.payload) {
        onSuccess(msg.payload);
      } else if (msg.type === 'FAILED') {
        onCancel(msg.reason || 'Test payment failed');
      } else {
        onCancel('Payment cancelled');
      }
    } catch {
      onCancel('Invalid checkout response');
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={() => onCancel('Cancelled')}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
          <View style={styles.titleRow}>
            <ShieldCheck size={20} color={colors.primary} />
            <Text style={[styles.title, { color: colors.text }]}>Razorpay Checkout (Test Mode)</Text>
          </View>
          <Pressable onPress={() => onCancel('Cancelled')} style={{ padding: 4 }}>
            <X size={22} color={colors.text} />
          </Pressable>
        </View>
        {visible && orderId && keyId ? (
          <WebView
            source={{ html: checkoutHtml }}
            onMessage={handleMessage}
            javaScriptEnabled
            domStorageEnabled
            style={{ flex: 1 }}
          />
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingTop: 48,
    paddingBottom: 12,
    paddingHorizontal: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  title: { fontSize: 16, fontWeight: '700' },
});
