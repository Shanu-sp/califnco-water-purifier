import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { ShieldCheck, X } from 'lucide-react-native';
import { useTheme } from '@/src/context/ThemeContext';
import { Spacing } from '@/src/constants/theme';

interface CashfreeWebViewModalProps {
  visible: boolean;
  checkoutUrl: string;
  cfOrderId: string;
  onSuccess: (cfOrderId: string) => void;
  onCancel: (reason?: string) => void;
}

export function CashfreeWebViewModal({
  visible,
  checkoutUrl,
  cfOrderId,
  onSuccess,
  onCancel,
}: CashfreeWebViewModalProps) {
  const { colors } = useTheme();

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data) as {
        type?: string;
        orderId?: string;
        orderStatus?: string;
      };
      if (msg.type === 'CASHFREE_RETURN') {
        if (msg.orderStatus === 'PAID') {
          onSuccess(msg.orderId || cfOrderId);
        } else {
          onCancel(`Payment status: ${msg.orderStatus || 'CANCELLED'}`);
        }
      }
    } catch {
      // Ignore non-JSON messages
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={() => onCancel('Cancelled')}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
          <View style={styles.titleRow}>
            <ShieldCheck size={20} color={colors.primary} />
            <Text style={[styles.title, { color: colors.text }]}>Cashfree Sandbox (Test Mode)</Text>
          </View>
          <Pressable onPress={() => onCancel('Cancelled')} style={{ padding: 4 }}>
            <X size={22} color={colors.text} />
          </Pressable>
        </View>
        {visible && checkoutUrl ? (
          <WebView
            source={{ uri: checkoutUrl }}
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
