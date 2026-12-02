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
import { MapPin, Wrench } from 'lucide-react-native';
import { ServiceBooking, ServiceType } from '@/src/types';
import { useAuth } from '@/src/context/AuthContext';
import { useTheme } from '@/src/context/ThemeContext';
import { createServiceBooking, subscribeUserBookings } from '@/src/services/firestore';
import { StateView } from '@/src/components/StateView';
import { StatusBadge } from '@/src/components/StatusBadge';
import { OsmAddressPickerModal } from '@/src/components/OsmAddressPickerModal';
import { Radius, Spacing } from '@/src/constants/theme';
import { formatTimestamp } from '@/src/utils/format';

const SERVICE_TYPES: { key: ServiceType; label: string }[] = [
  { key: 'installation', label: 'Installation' },
  { key: 'filter_change', label: 'Filter Change' },
  { key: 'repair', label: 'Repair' },
  { key: 'amc', label: 'Annual AMC' },
];

export default function ServiceScreen() {
  const { colors } = useTheme();
  const { firebaseUser, profile } = useAuth();
  const router = useRouter();

  const [serviceType, setServiceType] = useState<ServiceType>('installation');
  const [productName, setProductName] = useState('Califnco AquaPure RO+UV 7-Stage');
  const [preferredDate, setPreferredDate] = useState('Tomorrow 11:00 AM');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [mapOpen, setMapOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [bookings, setBookings] = useState<ServiceBooking[]>([]);
  const [loadingList, setLoadingList] = useState(true);

  useEffect(() => {
    if (profile) {
      setPhone((prev) => prev || profile.phone || '');
      setAddress((prev) => prev || profile.address || '');
    }
  }, [profile]);

  useEffect(() => {
    if (!firebaseUser) {
      setBookings([]);
      setLoadingList(false);
      return;
    }
    const unsub = subscribeUserBookings(
      firebaseUser.uid,
      (list) => {
        setBookings(list);
        setLoadingList(false);
      },
      () => setLoadingList(false)
    );
    return unsub;
  }, [firebaseUser]);

  if (!firebaseUser) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <StateView
          mode="empty"
          title="Sign in to book RO service"
          message="Schedule installation, filter replacement, repair, or AMC."
          onRetry={() => router.push('/auth/login')}
        />
      </View>
    );
  }

  const handleSubmit = async () => {
    if (!productName.trim() || !phone.trim() || !address.trim() || !preferredDate.trim()) {
      Alert.alert('Missing details', 'Please enter product name, phone, date, and address.');
      return;
    }
    setSubmitting(true);
    try {
      await createServiceBooking({
        userId: firebaseUser.uid,
        userName: profile?.name || 'Customer',
        phone: phone.trim(),
        productName: productName.trim(),
        serviceType,
        preferredDate: preferredDate.trim(),
        address: address.trim(),
        notes: notes.trim(),
      });
      setNotes('');
      Alert.alert('Booked!', 'Your service request is sent to the Califnco Service Desk.');
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Could not book service.');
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
        <View style={styles.titleRow}>
          <Wrench size={20} color={colors.primary} />
          <Text style={[styles.cardTitle, { color: colors.text }]}>Book Technician Visit</Text>
        </View>

        <Text style={[styles.label, { color: colors.text }]}>Service Type</Text>
        <View style={styles.typeGrid}>
          {SERVICE_TYPES.map((t) => {
            const active = serviceType === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => setServiceType(t.key)}
                style={[
                  styles.typeChip,
                  {
                    backgroundColor: active ? colors.primary : colors.surfaceAlt,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={{ color: active ? colors.white : colors.text, fontSize: 12, fontWeight: '700' }}>
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.label, { color: colors.text }]}>Purifier / Product Model</Text>
        <TextInput
          value={productName}
          onChangeText={setProductName}
          placeholder="Model name"
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
        />

        <Text style={[styles.label, { color: colors.text }]}>Preferred Date & Slot</Text>
        <TextInput
          value={preferredDate}
          onChangeText={setPreferredDate}
          placeholder="e.g. 03 Dec, 10 AM - 1 PM"
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
        />

        <Text style={[styles.label, { color: colors.text }]}>Contact Phone</Text>
        <TextInput
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          placeholder="9876543210"
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
        />

        <View style={styles.addrHeader}>
          <Text style={[styles.label, { color: colors.text, marginBottom: 0 }]}>Service Address</Text>
          <Pressable onPress={() => setMapOpen(true)} style={styles.mapLink}>
            <MapPin size={14} color={colors.primary} />
            <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>Pick on Map</Text>
          </Pressable>
        </View>
        <TextInput
          value={address}
          onChangeText={setAddress}
          multiline
          placeholder="Flat / Street / City / Pincode"
          placeholderTextColor={colors.textMuted}
          style={[
            styles.input,
            {
              color: colors.text,
              borderColor: colors.border,
              backgroundColor: colors.surface,
              height: 70,
              paddingTop: 10,
            },
          ]}
        />

        <Text style={[styles.label, { color: colors.text }]}>Issue / Notes (Optional)</Text>
        <TextInput
          value={notes}
          onChangeText={setNotes}
          placeholder="Low flow, TDS check, etc."
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
        />

        <Pressable
          onPress={handleSubmit}
          disabled={submitting}
          style={[styles.submitBtn, { backgroundColor: colors.primary, opacity: submitting ? 0.7 : 1 }]}
        >
          {submitting ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={{ color: colors.white, fontSize: 15, fontWeight: '700' }}>
              Request Service Booking
            </Text>
          )}
        </Pressable>
      </View>

      <Text style={[styles.sectionTitle, { color: colors.text }]}>Your Service Requests</Text>
      {loadingList ? (
        <ActivityIndicator color={colors.primary} />
      ) : bookings.length === 0 ? (
        <Text style={{ color: colors.textMuted, fontSize: 13 }}>No service bookings yet.</Text>
      ) : (
        bookings.map((b) => (
          <View
            key={b.id}
            style={[styles.bookingCard, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14, flex: 1 }}>
                {b.productName}
              </Text>
              <StatusBadge status={b.status} />
            </View>
            <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700', marginTop: 4 }}>
              {b.serviceType.replace(/_/g, ' ').toUpperCase()} • {b.preferredDate}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 4 }}>{b.address}</Text>
            <Text style={{ color: colors.textMuted, fontSize: 11, marginTop: 6 }}>
              Requested {formatTimestamp(b.createdAt)}
            </Text>
          </View>
        ))
      )}

      <OsmAddressPickerModal
        visible={mapOpen}
        onClose={() => setMapOpen(false)}
        onConfirm={(loc) => {
          setMapOpen(false);
          const clean =
            loc.formattedAddress ||
            [loc.street, loc.city, loc.state, loc.pincode].filter(Boolean).join(', ');
          setAddress(clean || `Lat ${loc.lat}, Lng ${loc.lng}`);
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: Spacing.lg, paddingBottom: 32 },
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: Spacing.md },
  cardTitle: { fontSize: 17, fontWeight: '800' },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 6, marginTop: Spacing.sm },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginBottom: Spacing.sm },
  typeChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  input: {
    height: 44,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    fontSize: 14,
  },
  addrHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.sm,
    marginBottom: 6,
  },
  mapLink: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  submitBtn: {
    height: 48,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.lg,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginBottom: Spacing.md },
  bookingCard: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
});
