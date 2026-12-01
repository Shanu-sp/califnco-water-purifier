import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, Gift, LogOut, Moon, Shield, User as UserIcon } from 'lucide-react-native';
import { useAuth } from '@/src/context/AuthContext';
import { useTheme } from '@/src/context/ThemeContext';
import { StatusBadge } from '@/src/components/StatusBadge';
import { Radius, Spacing } from '@/src/constants/theme';

export default function ProfileScreen() {
  const { colors, isDark, toggleTheme } = useTheme();
  const { firebaseUser, profile, updateUserProfile, signOut } = useAuth();
  const router = useRouter();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setName(profile.name || '');
      setPhone(profile.phone || '');
      setAddress(profile.address || '');
    }
  }, [profile]);

  const handleSave = async () => {
    if (!name.trim() || !phone.trim()) {
      Alert.alert('Validation', 'Name and phone cannot be empty.');
      return;
    }
    setSaving(true);
    try {
      await updateUserProfile({
        name: name.trim(),
        phone: phone.trim(),
        address: address.trim(),
      });
      Alert.alert('Saved', 'Profile updated in Firestore.');
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  if (!firebaseUser) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={styles.container}
      >
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, alignItems: 'center' }]}>
          <View style={[styles.avatar, { backgroundColor: colors.accentSoft }]}>
            <UserIcon size={32} color={colors.primary} />
          </View>
          <Text style={[styles.nameHeading, { color: colors.text }]}>Guest Shopper</Text>
          <Text style={{ color: colors.textMuted, textAlign: 'center', marginTop: 4, marginBottom: Spacing.lg }}>
            Sign in or apply as a Dealer to place orders and manage service requests.
          </Text>
          <Pressable
            onPress={() => router.push('/auth/login')}
            style={[styles.primaryBtn, { backgroundColor: colors.primary, width: '100%' }]}
          >
            <Text style={{ color: colors.white, fontWeight: '700', fontSize: 15 }}>Sign In / Register</Text>
          </Pressable>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.rowBetween}>
            <View style={styles.rowLeft}>
              <Moon size={18} color={colors.primary} />
              <Text style={{ color: colors.text, fontWeight: '600' }}>Dark Mode</Text>
            </View>
            <Switch value={isDark} onValueChange={toggleTheme} />
          </View>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
    >
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.nameHeading, { color: colors.text }]}>{profile?.name || 'User'}</Text>
            <Text style={{ color: colors.textMuted, fontSize: 13 }}>{profile?.email}</Text>
          </View>
          <StatusBadge status={profile?.role === 'dealer' ? `Dealer: ${profile.dealerStatus}` : profile?.role || 'customer'} />
        </View>

        {profile?.role === 'dealer' ? (
          <View style={[styles.dealerBox, { backgroundColor: colors.surfaceAlt }]}>
            <Shield size={16} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 13 }}>
                {profile.businessName || 'Dealer Account'}
              </Text>
              {profile.gstNumber ? (
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>GST: {profile.gstNumber}</Text>
              ) : null}
            </View>
          </View>
        ) : null}

        {profile?.referralCode ? (
          <View style={[styles.dealerBox, { backgroundColor: colors.accentSoft }]}>
            <Gift size={16} color={colors.primary} />
            <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 13 }}>
              Your Referral Code: {profile.referralCode}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Profile Details</Text>
        <Text style={[styles.label, { color: colors.text }]}>Full Name</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
        />
        <Text style={[styles.label, { color: colors.text }]}>Phone</Text>
        <TextInput
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
        />
        <Text style={[styles.label, { color: colors.text }]}>Default Delivery Address</Text>
        <TextInput
          value={address}
          onChangeText={setAddress}
          multiline
          placeholder="Add default shipping address"
          placeholderTextColor={colors.textMuted}
          style={[
            styles.input,
            { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface, height: 68, paddingTop: 10 },
          ]}
        />
        <Pressable
          onPress={handleSave}
          disabled={saving}
          style={[styles.primaryBtn, { backgroundColor: colors.primary, marginTop: Spacing.md }]}
        >
          {saving ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={{ color: colors.white, fontWeight: '700' }}>Save Profile</Text>
          )}
        </Pressable>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, gap: Spacing.md }]}>
        <Pressable onPress={() => router.push('/notifications')} style={styles.rowBetween}>
          <View style={styles.rowLeft}>
            <Bell size={18} color={colors.primary} />
            <Text style={{ color: colors.text, fontWeight: '600' }}>Notifications</Text>
          </View>
          <Text style={{ color: colors.primary, fontSize: 13, fontWeight: '700' }}>View</Text>
        </Pressable>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.rowBetween}>
          <View style={styles.rowLeft}>
            <Moon size={18} color={colors.primary} />
            <Text style={{ color: colors.text, fontWeight: '600' }}>Dark Mode</Text>
          </View>
          <Switch value={isDark} onValueChange={toggleTheme} />
        </View>
      </View>

      <Pressable
        onPress={signOut}
        style={[styles.logoutBtn, { backgroundColor: colors.dangerSoft }]}
      >
        <LogOut size={18} color={colors.danger} />
        <Text style={{ color: colors.danger, fontWeight: '700', fontSize: 15 }}>Sign Out</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: Spacing.lg, paddingBottom: 36 },
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  nameHeading: { fontSize: 18, fontWeight: '800' },
  dealerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    marginTop: Spacing.md,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginBottom: Spacing.sm },
  label: { fontSize: 13, fontWeight: '600', marginTop: Spacing.sm, marginBottom: 6 },
  input: {
    height: 44,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    fontSize: 14,
  },
  primaryBtn: {
    height: 46,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  divider: { height: 1 },
  logoutBtn: {
    height: 48,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
});
