import React from 'react';
import { FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react-native';
import { useCart } from '@/src/context/CartContext';
import { useAuth } from '@/src/context/AuthContext';
import { useTheme } from '@/src/context/ThemeContext';
import { StateView } from '@/src/components/StateView';
import { Radius, Spacing } from '@/src/constants/theme';
import { formatINR } from '@/src/utils/format';

export default function CartScreen() {
  const { colors } = useTheme();
  const { firebaseUser, isApprovedDealer } = useAuth();
  const {
    items,
    subtotal,
    dealerSavings,
    getEffectivePrice,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart();
  const router = useRouter();

  if (items.length === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <StateView
          mode="empty"
          title="Your cart is empty"
          message="Browse 50+ water purifiers, dispensers, pumps, and spare parts."
          onRetry={() => router.push('/(tabs)')}
        />
      </View>
    );
  }

  const handleCheckout = () => {
    if (!firebaseUser) {
      router.push('/auth/login');
      return;
    }
    router.push('/checkout');
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.product.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.headerRow}>
            <Text style={[styles.headerTitle, { color: colors.text }]}>
              {items.length} Product{items.length > 1 ? 's' : ''} in Cart
            </Text>
            <Pressable onPress={clearCart}>
              <Text style={{ color: colors.danger, fontSize: 13, fontWeight: '700' }}>Clear All</Text>
            </Pressable>
          </View>
        }
        renderItem={({ item }) => {
          const unitPrice = getEffectivePrice(item.product);
          return (
            <View
              style={[
                styles.card,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Image
                source={{ uri: item.product.imageUrl }}
                style={[styles.thumb, { backgroundColor: colors.surfaceAlt }]}
                resizeMode="contain"
              />
              <View style={styles.info}>
                <Text style={[styles.name, { color: colors.text }]} numberOfLines={2}>
                  {item.product.name}
                </Text>
                <Text style={[styles.unitPrice, { color: colors.primary }]}>
                  {formatINR(unitPrice)} × {item.quantity} = {formatINR(unitPrice * item.quantity)}
                </Text>

                <View style={styles.actionsRow}>
                  <View style={[styles.stepper, { borderColor: colors.border }]}>
                    <Pressable
                      onPress={() => updateQuantity(item.product.id, item.quantity - 1)}
                      style={styles.stepBtn}
                    >
                      <Minus size={14} color={colors.text} />
                    </Pressable>
                    <Text style={[styles.qtyText, { color: colors.text }]}>{item.quantity}</Text>
                    <Pressable
                      onPress={() => updateQuantity(item.product.id, item.quantity + 1)}
                      style={styles.stepBtn}
                    >
                      <Plus size={14} color={colors.text} />
                    </Pressable>
                  </View>

                  {isApprovedDealer ? (
                    <Pressable
                      onPress={() => updateQuantity(item.product.id, item.quantity + 5)}
                      style={[styles.bulkPill, { backgroundColor: colors.accentSoft }]}
                    >
                      <Text style={{ color: colors.primary, fontSize: 11, fontWeight: '700' }}>
                        +5 Bulk
                      </Text>
                    </Pressable>
                  ) : null}

                  <Pressable onPress={() => removeFromCart(item.product.id)} style={{ padding: 6 }}>
                    <Trash2 size={16} color={colors.danger} />
                  </Pressable>
                </View>
              </View>
            </View>
          );
        }}
      />

      <View style={[styles.footer, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        {isApprovedDealer && dealerSavings > 0 ? (
          <View style={[styles.savingsBox, { backgroundColor: colors.successSoft }]}>
            <Text style={{ color: colors.success, fontSize: 12, fontWeight: '700' }}>
              Wholesale Dealer Savings: {formatINR(dealerSavings)} saved!
            </Text>
          </View>
        ) : null}

        <View style={styles.totalRow}>
          <Text style={[styles.totalLabel, { color: colors.textMuted }]}>Order Subtotal</Text>
          <Text style={[styles.totalValue, { color: colors.text }]}>{formatINR(subtotal)}</Text>
        </View>

        <Pressable
          onPress={handleCheckout}
          style={[styles.checkoutBtn, { backgroundColor: colors.primary }]}
        >
          <ShoppingBag size={18} color={colors.white} />
          <Text style={[styles.checkoutText, { color: colors.white }]}>
            {firebaseUser ? 'Proceed to Checkout' : 'Sign In to Checkout'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  list: { padding: Spacing.lg, paddingBottom: 24 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  headerTitle: { fontSize: 15, fontWeight: '700' },
  card: {
    flexDirection: 'row',
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    gap: Spacing.md,
  },
  thumb: { width: 78, height: 78, borderRadius: Radius.md },
  info: { flex: 1, justifyContent: 'space-between' },
  name: { fontSize: 14, fontWeight: '700' },
  unitPrice: { fontSize: 13, fontWeight: '700', marginTop: 4 },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.sm,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.sm,
  },
  stepBtn: { paddingHorizontal: 10, paddingVertical: 6 },
  qtyText: { fontSize: 13, fontWeight: '700', minWidth: 24, textAlign: 'center' },
  bulkPill: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: Radius.sm },
  footer: {
    padding: Spacing.lg,
    borderTopWidth: 1,
    gap: Spacing.md,
  },
  savingsBox: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.sm,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: { fontSize: 14, fontWeight: '600' },
  totalValue: { fontSize: 20, fontWeight: '800' },
  checkoutBtn: {
    height: 50,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  checkoutText: { fontSize: 16, fontWeight: '700' },
});
