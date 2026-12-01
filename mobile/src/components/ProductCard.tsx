import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Plus } from 'lucide-react-native';
import { Product } from '@/src/types';
import { useTheme } from '@/src/context/ThemeContext';
import { Radius, Spacing } from '@/src/constants/theme';
import { formatINR } from '@/src/utils/format';

interface ProductCardProps {
  product: Product;
  isApprovedDealer: boolean;
  onPress: () => void;
  onQuickAdd: () => void;
}

export function ProductCard({
  product,
  isApprovedDealer,
  onPress,
  onQuickAdd,
}: ProductCardProps) {
  const { colors } = useTheme();
  const displayPrice = isApprovedDealer ? product.wholesalePrice : product.retailPrice;
  const discountPct = Math.round(
    ((product.retailPrice - product.wholesalePrice) / product.retailPrice) * 100
  );
  const outOfStock = product.stock <= 0;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          opacity: pressed ? 0.92 : 1,
        },
      ]}
    >
      <View style={[styles.imageWrap, { backgroundColor: colors.surfaceAlt }]}>
        <Image source={{ uri: product.imageUrl }} style={styles.image} resizeMode="contain" />
        {isApprovedDealer ? (
          <View style={[styles.dealerBadge, { backgroundColor: colors.success }]}>
            <Text style={styles.dealerBadgeText}>-{discountPct}% DEALER</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.body}>
        <Text style={[styles.category, { color: colors.primary }]} numberOfLines={1}>
          {product.category}
        </Text>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
          {product.name}
        </Text>

        <View style={styles.footer}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.price, { color: colors.text }]}>{formatINR(displayPrice)}</Text>
            {isApprovedDealer ? (
              <Text style={[styles.strike, { color: colors.textMuted }]}>
                {formatINR(product.retailPrice)}
              </Text>
            ) : (
              <Text style={[styles.stockText, { color: outOfStock ? colors.danger : colors.textMuted }]}>
                {outOfStock ? 'Out of stock' : `${product.stock} in stock`}
              </Text>
            )}
          </View>

          <Pressable
            onPress={(e) => {
              e.stopPropagation?.();
              if (!outOfStock) onQuickAdd();
            }}
            disabled={outOfStock}
            style={[
              styles.addBtn,
              { backgroundColor: outOfStock ? colors.border : colors.primary },
            ]}
          >
            <Plus size={18} color={colors.white} />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: Radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: Spacing.md,
  },
  imageWrap: {
    height: 140,
    width: '100%',
    padding: Spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  dealerBadge: {
    position: 'absolute',
    top: Spacing.sm,
    left: Spacing.sm,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  dealerBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  body: {
    padding: Spacing.md,
    flex: 1,
    justifyContent: 'space-between',
  },
  category: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginBottom: 3,
  },
  title: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
    minHeight: 36,
    marginBottom: Spacing.sm,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: Spacing.xs,
  },
  price: {
    fontSize: 16,
    fontWeight: '800',
  },
  strike: {
    fontSize: 11,
    textDecorationLine: 'line-through',
  },
  stockText: {
    fontSize: 11,
    marginTop: 1,
  },
  addBtn: {
    width: 34,
    height: 34,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
