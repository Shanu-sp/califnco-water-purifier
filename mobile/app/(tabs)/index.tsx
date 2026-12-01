import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, Droplets, Search, ShieldCheck, X } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PRODUCT_CATEGORIES, Product, ProductCategory } from '@/src/types';
import { fetchActiveProducts } from '@/src/services/firestore';
import { useAuth } from '@/src/context/AuthContext';
import { useCart } from '@/src/context/CartContext';
import { useTheme } from '@/src/context/ThemeContext';
import { ProductCard } from '@/src/components/ProductCard';
import { StateView } from '@/src/components/StateView';
import { Radius, Spacing } from '@/src/constants/theme';

export default function ShopScreen() {
  const { colors } = useTheme();
  const { profile, isApprovedDealer, isPendingDealer, isRejectedDealer } = useAuth();
  const { addToCart } = useCart();
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | ProductCategory>('All');
  const [toast, setToast] = useState('');

  const loadProducts = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const items = await fetchActiveProducts();
      setProducts(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load catalog.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCat = selectedCategory === 'All' || p.category === selectedCategory;
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [products, selectedCategory, search]);

  const handleQuickAdd = (product: Product) => {
    const qty = isApprovedDealer ? Math.max(1, product.minBulkQty || 1) : 1;
    addToCart(product, qty);
    setToast(`Added ${qty}x ${product.name.slice(0, 26)}...`);
    setTimeout(() => setToast(''), 2000);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Top Bar */}
      <View style={[styles.topBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <View style={styles.brandRow}>
          <View style={[styles.logoBadge, { backgroundColor: colors.primary }]}>
            <Droplets size={18} color={colors.white} />
          </View>
          <View>
            <Text style={[styles.brandName, { color: colors.text }]}>Califnco PureWater</Text>
            <Text style={[styles.brandSub, { color: colors.textMuted }]}>
              {isApprovedDealer
                ? 'Approved Dealer • Wholesale Active'
                : profile
                ? `Welcome, ${profile.name.split(' ')[0]}`
                : 'RO Purifiers, Dispensers & Spares'}
            </Text>
          </View>
        </View>

        <View style={styles.topActions}>
          {!profile ? (
            <Pressable
              onPress={() => router.push('/auth/login')}
              style={[styles.signInPill, { backgroundColor: colors.accentSoft }]}
            >
              <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>Sign In</Text>
            </Pressable>
          ) : null}
          <Pressable
            onPress={() => router.push('/notifications')}
            style={[styles.iconBtn, { backgroundColor: colors.surfaceAlt }]}
          >
            <Bell size={18} color={colors.text} />
          </Pressable>
        </View>
      </View>

      {/* Role / Dealer Status Banners */}
      {isPendingDealer ? (
        <View style={[styles.banner, { backgroundColor: colors.warningSoft }]}>
          <Text style={[styles.bannerText, { color: colors.warning }]}>
            Dealer account pending Admin approval — retail prices shown until approved.
          </Text>
        </View>
      ) : null}
      {isRejectedDealer ? (
        <View style={[styles.banner, { backgroundColor: colors.dangerSoft }]}>
          <Text style={[styles.bannerText, { color: colors.danger }]}>
            Dealer application was rejected — standard retail pricing applies.
          </Text>
        </View>
      ) : null}
      {isApprovedDealer ? (
        <View style={[styles.banner, { backgroundColor: colors.successSoft }]}>
          <ShieldCheck size={15} color={colors.success} />
          <Text style={[styles.bannerText, { color: colors.success, marginLeft: 6 }]}>
            Wholesale Dealer Pricing Unlocked — Bulk MOQs enabled
          </Text>
        </View>
      ) : null}

      {/* Search + Categories */}
      <View style={styles.controlsWrap}>
        <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Search size={18} color={colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search 50+ purifiers, pumps, filters..."
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.text }]}
          />
          {search ? (
            <Pressable onPress={() => setSearch('')}>
              <X size={16} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catsRow}
        >
          {(['All', ...PRODUCT_CATEGORIES] as const).map((cat) => {
            const active = selectedCategory === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => setSelectedCategory(cat)}
                style={[
                  styles.catPill,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={{
                    color: active ? colors.white : colors.text,
                    fontSize: 12,
                    fontWeight: '700',
                  }}
                >
                  {cat}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Catalog Grid */}
      {loading ? (
        <StateView mode="loading" message="Loading Califnco catalog..." />
      ) : error ? (
        <StateView mode="error" title="Could not load products" message={error} onRetry={() => loadProducts()} />
      ) : filteredProducts.length === 0 ? (
        <StateView
          mode="empty"
          title="No matching products"
          message="Try clearing your search or choosing another category."
          onRetry={() => {
            setSearch('');
            setSelectedCategory('All');
          }}
        />
      ) : (
        <FlatList
          data={filteredProducts}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={styles.gridContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadProducts(true)}
              tintColor={colors.primary}
            />
          }
          ListHeaderComponent={
            <Text style={[styles.countLabel, { color: colors.textMuted }]}>
              Showing {filteredProducts.length} products
            </Text>
          }
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              isApprovedDealer={isApprovedDealer}
              onPress={() => router.push({ pathname: '/product/[id]', params: { id: item.id } })}
              onQuickAdd={() => handleQuickAdd(item)}
            />
          )}
        />
      )}

      {toast ? (
        <View style={[styles.toast, { backgroundColor: colors.text }]}>
          <Text style={{ color: colors.surface, fontSize: 13, fontWeight: '600' }}>{toast}</Text>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flex: 1 },
  logoBadge: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: { fontSize: 16, fontWeight: '800' },
  brandSub: { fontSize: 11, fontWeight: '500' },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  signInPill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  bannerText: { fontSize: 12, fontWeight: '700', flex: 1 },
  controlsWrap: { paddingTop: Spacing.md },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.lg,
    paddingHorizontal: Spacing.md,
    height: 44,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  searchInput: { flex: 1, fontSize: 14 },
  catsRow: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },
  catPill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 7,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  countLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: Spacing.sm,
  },
  gridContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: 24,
  },
  gridRow: {
    gap: Spacing.md,
  },
  toast: {
    position: 'absolute',
    bottom: 16,
    alignSelf: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: 10,
    borderRadius: Radius.full,
    elevation: 4,
  },
});
