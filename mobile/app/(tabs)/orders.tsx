import React, { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Order } from '@/src/types';
import { useAuth } from '@/src/context/AuthContext';
import { useTheme } from '@/src/context/ThemeContext';
import { subscribeUserOrders } from '@/src/services/firestore';
import { StateView } from '@/src/components/StateView';
import { StatusBadge } from '@/src/components/StatusBadge';
import { Radius, Spacing } from '@/src/constants/theme';
import { formatINR, formatTimestamp } from '@/src/utils/format';

export default function OrdersScreen() {
  const { colors } = useTheme();
  const { firebaseUser } = useAuth();
  const router = useRouter();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!firebaseUser) {
      setOrders([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    const unsub = subscribeUserOrders(
      firebaseUser.uid,
      (list) => {
        setOrders(list);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return unsub;
  }, [firebaseUser]);

  if (!firebaseUser) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <StateView
          mode="empty"
          title="Sign in to view your orders"
          message="Track customer and bulk dealer orders in real time."
          onRetry={() => router.push('/auth/login')}
        />
      </View>
    );
  }

  if (loading) {
    return <StateView mode="loading" message="Syncing order history..." />;
  }

  if (error) {
    return <StateView mode="error" title="Could not load orders" message={error} />;
  }

  if (orders.length === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <StateView
          mode="empty"
          title="No orders placed yet"
          message="Add products to your cart and place your first order."
          onRetry={() => router.push('/(tabs)')}
        />
      </View>
    );
  }

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: colors.background }}
      data={orders}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.list}
      renderItem={({ item }) => (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.topRow}>
            <View>
              <Text style={[styles.orderNum, { color: colors.text }]}>{item.orderNumber}</Text>
              <Text style={[styles.dateText, { color: colors.textMuted }]}>
                {formatTimestamp(item.createdAt)}
              </Text>
            </View>
            <StatusBadge status={item.orderStatus} />
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          {item.items.map((line, idx) => (
            <View key={`${line.productId}-${idx}`} style={styles.itemRow}>
              <Text style={[styles.itemName, { color: colors.text }]} numberOfLines={1}>
                {line.qty}× {line.name}
              </Text>
              <Text style={[styles.itemPrice, { color: colors.text }]}>
                {formatINR(line.lineTotal)}
              </Text>
            </View>
          ))}

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.bottomRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
              <StatusBadge status={item.paymentStatus} />
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                {item.paymentMethod === 'cashfree_sandbox'
                  ? 'Cashfree Sandbox'
                  : item.paymentMethod === 'razorpay_test'
                  ? 'Razorpay Test'
                  : 'COD Demo'}
              </Text>
            </View>
            <Text style={[styles.totalText, { color: colors.primary }]}>
              {formatINR(item.totalAmount)}
            </Text>
          </View>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: Spacing.lg, paddingBottom: 28 },
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  orderNum: { fontSize: 15, fontWeight: '800' },
  dateText: { fontSize: 12, marginTop: 2 },
  divider: { height: 1, marginVertical: Spacing.md },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
    gap: Spacing.md,
  },
  itemName: { fontSize: 13, flex: 1 },
  itemPrice: { fontSize: 13, fontWeight: '700' },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalText: { fontSize: 17, fontWeight: '800' },
});
