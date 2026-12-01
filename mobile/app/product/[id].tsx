import React, { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { doc, getDoc } from 'firebase/firestore';
import { Maximize2, Minus, Plus, ShoppingCart } from 'lucide-react-native';
import { db } from '@/src/config/firebase';
import { Product } from '@/src/types';
import { useAuth } from '@/src/context/AuthContext';
import { useCart } from '@/src/context/CartContext';
import { useTheme } from '@/src/context/ThemeContext';
import { StateView } from '@/src/components/StateView';
import { ImageLightbox } from '@/src/components/ImageLightbox';
import { Radius, Spacing } from '@/src/constants/theme';
import { formatINR } from '@/src/utils/format';

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { isApprovedDealer } = useAuth();
  const { addToCart } = useCart();
  const router = useRouter();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [qty, setQty] = useState(1);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getDoc(doc(db, 'products', id))
      .then((snap) => {
        if (!snap.exists()) {
          setError('Product not found.');
        } else {
          const data = { id: snap.id, ...(snap.data() as Omit<Product, 'id'>) };
          setProduct(data);
          setQty(isApprovedDealer ? Math.max(1, data.minBulkQty || 1) : 1);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load product.'))
      .finally(() => setLoading(false));
  }, [id, isApprovedDealer]);

  if (loading) return <StateView mode="loading" message="Loading product details..." />;
  if (error || !product) {
    return <StateView mode="error" title="Unavailable" message={error || 'Product not found'} />;
  }

  const unitPrice = isApprovedDealer ? product.wholesalePrice : product.retailPrice;
  const outOfStock = product.stock <= 0;

  const handleAdd = () => {
    addToCart(product, qty);
    router.push('/(tabs)/cart');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Pressable
          onPress={() => setLightboxOpen(true)}
          style={[styles.imageCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Image source={{ uri: product.imageUrl }} style={styles.image} resizeMode="contain" />
          <View style={[styles.zoomBadge, { backgroundColor: colors.surfaceAlt }]}>
            <Maximize2 size={14} color={colors.text} />
            <Text style={{ color: colors.text, fontSize: 11, fontWeight: '700' }}>Tap to Zoom</Text>
          </View>
        </Pressable>

        <View style={styles.content}>
          <Text style={[styles.category, { color: colors.primary }]}>{product.category}</Text>
          <Text style={[styles.title, { color: colors.text }]}>{product.name}</Text>

          <View style={styles.priceRow}>
            <Text style={[styles.price, { color: colors.text }]}>{formatINR(unitPrice)}</Text>
            {isApprovedDealer ? (
              <View style={styles.wholesaleMeta}>
                <Text style={[styles.strike, { color: colors.textMuted }]}>
                  {formatINR(product.retailPrice)}
                </Text>
                <View style={[styles.pill, { backgroundColor: colors.successSoft }]}>
                  <Text style={{ color: colors.success, fontSize: 11, fontWeight: '800' }}>
                    WHOLESALE PRICE
                  </Text>
                </View>
              </View>
            ) : null}
          </View>

          <Text style={{ color: outOfStock ? colors.danger : colors.success, fontSize: 13, fontWeight: '700', marginTop: 4 }}>
            {outOfStock ? 'Currently Out of Stock' : `In Stock (${product.stock} units available)`}
          </Text>

          {isApprovedDealer ? (
            <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 4 }}>
              Suggested bulk MOQ: {product.minBulkQty} units
            </Text>
          ) : null}

          <Text style={[styles.desc, { color: colors.textMuted }]}>{product.description}</Text>

          <View style={[styles.specsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.specsHeading, { color: colors.text }]}>Technical Specifications</Text>
            {Object.entries(product.specs || {}).map(([k, v]) => (
              <View key={k} style={[styles.specRow, { borderTopColor: colors.border }]}>
                <Text style={{ color: colors.textMuted, fontSize: 13 }}>{k}</Text>
                <Text style={{ color: colors.text, fontSize: 13, fontWeight: '700' }}>{v}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        <View style={[styles.stepper, { borderColor: colors.border }]}>
          <Pressable
            onPress={() => setQty((q) => Math.max(1, q - 1))}
            style={styles.stepBtn}
          >
            <Minus size={16} color={colors.text} />
          </Pressable>
          <Text style={[styles.qtyText, { color: colors.text }]}>{qty}</Text>
          <Pressable
            onPress={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
            style={styles.stepBtn}
          >
            <Plus size={16} color={colors.text} />
          </Pressable>
        </View>

        <Pressable
          onPress={handleAdd}
          disabled={outOfStock}
          style={[
            styles.addBtn,
            { backgroundColor: outOfStock ? colors.border : colors.primary },
          ]}
        >
          <ShoppingCart size={18} color={colors.white} />
          <Text style={{ color: colors.white, fontSize: 15, fontWeight: '700' }}>
            Add • {formatINR(unitPrice * qty)}
          </Text>
        </Pressable>
      </View>

      <ImageLightbox
        visible={lightboxOpen}
        imageUrl={product.imageUrl}
        title={product.name}
        onClose={() => setLightboxOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 24 },
  imageCard: {
    height: 280,
    margin: Spacing.lg,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: { width: '100%', height: '100%' },
  zoomBadge: {
    position: 'absolute',
    bottom: Spacing.md,
    right: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  content: { paddingHorizontal: Spacing.lg },
  category: { fontSize: 12, fontWeight: '800', textTransform: 'uppercase' },
  title: { fontSize: 20, fontWeight: '800', marginTop: 4, lineHeight: 26 },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginTop: Spacing.md },
  price: { fontSize: 24, fontWeight: '800' },
  wholesaleMeta: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  strike: { fontSize: 15, textDecorationLine: 'line-through' },
  pill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: Radius.sm },
  desc: { fontSize: 14, lineHeight: 21, marginTop: Spacing.md },
  specsCard: {
    marginTop: Spacing.lg,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.lg,
  },
  specsHeading: { fontSize: 15, fontWeight: '800', marginBottom: Spacing.sm },
  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 9,
    borderTopWidth: 1,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    borderTopWidth: 1,
    gap: Spacing.md,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.md,
    height: 48,
  },
  stepBtn: { paddingHorizontal: 12, height: '100%', justifyContent: 'center' },
  qtyText: { fontSize: 15, fontWeight: '800', minWidth: 26, textAlign: 'center' },
  addBtn: {
    flex: 1,
    height: 48,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
});
