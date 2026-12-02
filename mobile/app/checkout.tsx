import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { CreditCard, MapPin, Truck } from 'lucide-react-native';
import { useAuth } from '@/src/context/AuthContext';
import { useCart } from '@/src/context/CartContext';
import { useTheme } from '@/src/context/ThemeContext';
import {
  createCashfreeTestOrder,
  createRazorpayTestOrder,
  createTrustedOrder,
} from '@/src/services/firestore';
import { OsmAddressPickerModal } from '@/src/components/OsmAddressPickerModal';
import { CashfreeWebViewModal } from '@/src/components/CashfreeWebViewModal';
import {
  RazorpaySuccessResult,
  RazorpayWebViewModal,
} from '@/src/components/RazorpayWebViewModal';
import { PaymentMethod } from '@/src/types';
import { Radius, Spacing } from '@/src/constants/theme';
import { formatINR } from '@/src/utils/format';

export default function CheckoutScreen() {
  const { colors } = useTheme();
  const { profile } = useAuth();
  const { items, subtotal, clearCart } = useCart();
  const router = useRouter();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');
  const [coords, setCoords] = useState<{ lat?: number; lng?: number }>({});
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cashfree_sandbox');

  const [mapOpen, setMapOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [cfSession, setCfSession] = useState<{
    visible: boolean;
    checkoutUrl: string;
    cfOrderId: string;
  }>({ visible: false, checkoutUrl: '', cfOrderId: '' });
  const [rzpSession, setRzpSession] = useState<{
    visible: boolean;
    keyId: string;
    orderId: string;
    amountPaise: number;
  }>({ visible: false, keyId: '', orderId: '', amountPaise: 0 });

  useEffect(() => {
    if (profile) {
      setFullName((prev) => prev || profile.name || '');
      setPhone((prev) => prev || profile.phone || '');
      setStreet((prev) => prev || profile.address || '');
    }
  }, [profile]);

  const validateAddress = () => {
    if (!fullName.trim() || !phone.trim() || !street.trim() || !city.trim() || !stateName.trim() || !pincode.trim()) {
      Alert.alert('Incomplete Address', 'Please fill all delivery address fields.');
      return false;
    }
    if (items.length === 0) {
      Alert.alert('Empty Cart', 'Your cart has no items.');
      return false;
    }
    return true;
  };

  const payloadItems = items.map((i) => ({ productId: i.product.id, quantity: i.quantity }));

  const finalizeOrder = async (opts?: {
    cashfreeOrderId?: string;
    rzpResult?: RazorpaySuccessResult;
  }) => {
    const result = await createTrustedOrder({
      items: payloadItems,
      shippingAddress: {
        fullName: fullName.trim(),
        phone: phone.trim(),
        street: street.trim(),
        city: city.trim(),
        state: stateName.trim(),
        pincode: pincode.trim(),
        ...(coords.lat && coords.lng ? { lat: coords.lat, lng: coords.lng } : {}),
      },
      paymentMethod,
      ...(opts?.cashfreeOrderId ? { cashfreeOrderId: opts.cashfreeOrderId } : {}),
      ...(opts?.rzpResult
        ? {
            razorpayOrderId: opts.rzpResult.razorpay_order_id,
            razorpayPaymentId: opts.rzpResult.razorpay_payment_id,
            razorpaySignature: opts.rzpResult.razorpay_signature,
          }
        : {}),
    });

    clearCart();
    Alert.alert(
      'Order Confirmed!',
      `Order ${result.orderNumber} (${formatINR(result.totalAmount)}) synced to Firestore & Admin Panel.`,
      [{ text: 'View Orders', onPress: () => router.replace('/(tabs)/orders') }]
    );
  };

  const handlePlaceOrder = async () => {
    if (!validateAddress()) return;
    setSubmitting(true);
    try {
      if (paymentMethod === 'cod') {
        await finalizeOrder();
      } else if (paymentMethod === 'cashfree_sandbox') {
        const session = await createCashfreeTestOrder(payloadItems, phone.trim());
        setCfSession({
          visible: true,
          checkoutUrl: session.checkoutUrl,
          cfOrderId: session.cfOrderId,
        });
      } else {
        const session = await createRazorpayTestOrder(payloadItems);
        setRzpSession({
          visible: true,
          keyId: session.keyId,
          orderId: session.razorpayOrderId,
          amountPaise: session.amountPaise,
        });
      }
    } catch (err) {
      Alert.alert('Checkout Failed', err instanceof Error ? err.message : 'Unable to complete order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
    >
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.rowBetween}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Delivery Address</Text>
          <Pressable onPress={() => setMapOpen(true)} style={styles.mapBtn}>
            <MapPin size={14} color={colors.primary} />
            <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>
              Pick on OSM Map
            </Text>
          </Pressable>
        </View>

        {coords.lat && coords.lng ? (
          <Text style={{ color: colors.success, fontSize: 12, fontWeight: '600', marginBottom: 8 }}>
            GPS Pin Saved: {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
          </Text>
        ) : null}

        <Input label="Full Name" value={fullName} onChangeText={setFullName} colors={colors} />
        <Input label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" colors={colors} />
        <Input label="Street / House / Landmark" value={street} onChangeText={setStreet} colors={colors} />
        <View style={styles.twoCol}>
          <View style={{ flex: 1 }}>
            <Input label="City" value={city} onChangeText={setCity} colors={colors} />
          </View>
          <View style={{ flex: 1 }}>
            <Input label="State" value={stateName} onChangeText={setStateName} colors={colors} />
          </View>
        </View>
        <Input label="Pincode" value={pincode} onChangeText={setPincode} keyboardType="number-pad" colors={colors} />
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: Spacing.md }]}>
          Payment Mode
        </Text>

        <Pressable
          onPress={() => setPaymentMethod('cashfree_sandbox')}
          style={[
            styles.payOption,
            {
              borderColor: paymentMethod === 'cashfree_sandbox' ? colors.primary : colors.border,
              backgroundColor: paymentMethod === 'cashfree_sandbox' ? colors.accentSoft : colors.surface,
            },
          ]}
        >
          <CreditCard size={20} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontWeight: '700' }}>Cashfree Sandbox (Test Mode)</Text>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>
              Simulated Card/UPI/NetBanking — ₹0 real money charged
            </Text>
          </View>
        </Pressable>

        <Pressable
          onPress={() => setPaymentMethod('cod')}
          style={[
            styles.payOption,
            {
              borderColor: paymentMethod === 'cod' ? colors.primary : colors.border,
              backgroundColor: paymentMethod === 'cod' ? colors.accentSoft : colors.surface,
              marginTop: Spacing.sm,
            },
          ]}
        >
          <Truck size={20} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontWeight: '700' }}>Cash on Delivery (Demo)</Text>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>
              Instant Firestore order sync without payment popup
            </Text>
          </View>
        </Pressable>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.rowBetween}>
          <Text style={{ color: colors.textMuted, fontWeight: '600' }}>Items ({items.length})</Text>
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800' }}>
            {formatINR(subtotal)}
          </Text>
        </View>
        <Pressable
          onPress={handlePlaceOrder}
          disabled={submitting}
          style={[styles.orderBtn, { backgroundColor: colors.primary, opacity: submitting ? 0.7 : 1 }]}
        >
          {submitting ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={{ color: colors.white, fontSize: 16, fontWeight: '700' }}>
              {paymentMethod === 'cod'
                ? `Place Order • ${formatINR(subtotal)}`
                : `Pay ${formatINR(subtotal)} (Test Mode)`}
            </Text>
          )}
        </Pressable>
      </View>

      <OsmAddressPickerModal
        visible={mapOpen}
        onClose={() => setMapOpen(false)}
        onConfirm={(loc) => {
          setMapOpen(false);
          setCoords({ lat: loc.lat, lng: loc.lng });
          if (loc.street) setStreet(loc.street);
          else if (loc.formattedAddress) setStreet(loc.formattedAddress);
          if (loc.city) setCity(loc.city);
          if (loc.state) setStateName(loc.state);
          if (loc.pincode) setPincode(loc.pincode);
        }}
      />

      <CashfreeWebViewModal
        visible={cfSession.visible}
        checkoutUrl={cfSession.checkoutUrl}
        cfOrderId={cfSession.cfOrderId}
        onCancel={(reason) => {
          setCfSession((s) => ({ ...s, visible: false }));
          Alert.alert('Payment Cancelled', reason || 'Test payment was not completed.');
        }}
        onSuccess={async (cfOrderId) => {
          setCfSession((s) => ({ ...s, visible: false }));
          setSubmitting(true);
          try {
            await finalizeOrder({ cashfreeOrderId: cfOrderId });
          } catch (err) {
            Alert.alert('Verification Error', err instanceof Error ? err.message : 'Order failed');
          } finally {
            setSubmitting(false);
          }
        }}
      />

      <RazorpayWebViewModal
        visible={rzpSession.visible}
        keyId={rzpSession.keyId}
        orderId={rzpSession.orderId}
        amountPaise={rzpSession.amountPaise}
        customerName={fullName}
        customerEmail={profile?.email || 'customer@califnco.demo'}
        customerPhone={phone}
        onCancel={(reason) => {
          setRzpSession((s) => ({ ...s, visible: false }));
          Alert.alert('Payment Cancelled', reason || 'Test payment was not completed.');
        }}
        onSuccess={async (result) => {
          setRzpSession((s) => ({ ...s, visible: false }));
          setSubmitting(true);
          try {
            await finalizeOrder({ rzpResult: result });
          } catch (err) {
            Alert.alert('Verification Error', err instanceof Error ? err.message : 'Order failed');
          } finally {
            setSubmitting(false);
          }
        }}
      />
    </ScrollView>
  );
}

function Input({
  label,
  colors,
  ...props
}: {
  label: string;
  colors: ReturnType<typeof useTheme>['colors'];
} & React.ComponentProps<typeof TextInput>) {
  return (
    <View style={{ marginBottom: Spacing.sm + 2 }}>
      <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textMuted, marginBottom: 4 }}>
        {label}
      </Text>
      <TextInput
        placeholderTextColor={colors.textMuted}
        style={{
          height: 44,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.surface,
          color: colors.text,
          borderRadius: Radius.md,
          paddingHorizontal: Spacing.md,
          fontSize: 14,
        }}
        {...props}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: Spacing.lg, paddingBottom: 32 },
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  mapBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  twoCol: { flexDirection: 'row', gap: Spacing.md },
  payOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderWidth: 1.5,
    borderRadius: Radius.md,
  },
  orderBtn: {
    height: 50,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.md,
  },
});
