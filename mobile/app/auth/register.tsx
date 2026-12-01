import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Link, useRouter } from 'expo-router';
import { useAuth } from '@/src/context/AuthContext';
import { useTheme } from '@/src/context/ThemeContext';
import { Radius, Spacing } from '@/src/constants/theme';

export default function RegisterScreen() {
  const { registerCustomer, registerDealer } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();

  const [accountType, setAccountType] = useState<'customer' | 'dealer'>('customer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [referredBy, setReferredBy] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async () => {
    setError('');
    if (!name.trim() || !email.trim() || !phone.trim() || password.length < 6) {
      setError('Fill all required fields (password minimum 6 characters).');
      return;
    }
    if (accountType === 'dealer' && !businessName.trim()) {
      setError('Business Name is required for Dealer registration.');
      return;
    }

    setSubmitting(true);
    try {
      if (accountType === 'customer') {
        await registerCustomer({ name, email, phone, password, referredBy });
      } else {
        await registerDealer({ name, email, phone, password, businessName, gstNumber });
      }
      router.replace('/(tabs)');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={[styles.heading, { color: colors.text }]}>Create Your Account</Text>
        <Text style={[styles.sub, { color: colors.textMuted }]}>
          Choose Customer for retail shopping or Dealer for wholesale bulk orders
        </Text>

        <View style={[styles.toggleRow, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
          {(['customer', 'dealer'] as const).map((type) => {
            const active = accountType === type;
            return (
              <Pressable
                key={type}
                onPress={() => setAccountType(type)}
                style={[
                  styles.toggleBtn,
                  active ? { backgroundColor: colors.primary } : null,
                ]}
              >
                <Text style={{ color: active ? colors.white : colors.text, fontWeight: '700' }}>
                  {type === 'customer' ? 'Customer' : 'Dealer (Wholesale)'}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {accountType === 'dealer' ? (
          <View style={[styles.infoBanner, { backgroundColor: colors.warningSoft }]}>
            <Text style={{ color: colors.warning, fontSize: 12, fontWeight: '600', lineHeight: 18 }}>
              Dealer accounts start in Pending status. Wholesale prices unlock automatically once
              approved by Admin.
            </Text>
          </View>
        ) : null}

        {error ? (
          <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft }]}>
            <Text style={{ color: colors.danger, fontSize: 13, fontWeight: '600' }}>{error}</Text>
          </View>
        ) : null}

        <Field label="Full Name *" value={name} onChangeText={setName} placeholder="Rahul Sharma" colors={colors} />
        <Field
          label="Email Address *"
          value={email}
          onChangeText={setEmail}
          placeholder="rahul@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          colors={colors}
        />
        <Field
          label="Phone Number *"
          value={phone}
          onChangeText={setPhone}
          placeholder="9876543210"
          keyboardType="phone-pad"
          colors={colors}
        />
        <Field
          label="Password *"
          value={password}
          onChangeText={setPassword}
          placeholder="Minimum 6 characters"
          secureTextEntry
          colors={colors}
        />

        {accountType === 'dealer' ? (
          <>
            <Field
              label="Business / Shop Name *"
              value={businessName}
              onChangeText={setBusinessName}
              placeholder="AquaCare Enterprises"
              colors={colors}
            />
            <Field
              label="GST Number (Optional)"
              value={gstNumber}
              onChangeText={setGstNumber}
              placeholder="27ABCDE1234F1Z5"
              autoCapitalize="characters"
              colors={colors}
            />
          </>
        ) : (
          <Field
            label="Referral Code (Optional)"
            value={referredBy}
            onChangeText={setReferredBy}
            placeholder="e.g. CALIF1234"
            autoCapitalize="characters"
            colors={colors}
          />
        )}

        <Pressable
          onPress={handleRegister}
          disabled={submitting}
          style={[styles.submitBtn, { backgroundColor: colors.primary, opacity: submitting ? 0.7 : 1 }]}
        >
          {submitting ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={{ color: colors.white, fontSize: 16, fontWeight: '700' }}>
              {accountType === 'dealer' ? 'Apply as Dealer' : 'Create Customer Account'}
            </Text>
          )}
        </Pressable>

        <View style={styles.footerRow}>
          <Text style={{ color: colors.textMuted }}>Already have an account? </Text>
          <Link href="/auth/login" asChild>
            <Pressable>
              <Text style={{ color: colors.primary, fontWeight: '700' }}>Sign In</Text>
            </Pressable>
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({
  label,
  colors,
  ...props
}: {
  label: string;
  colors: ReturnType<typeof useTheme>['colors'];
} & React.ComponentProps<typeof TextInput>) {
  return (
    <View style={{ marginBottom: Spacing.md }}>
      <Text style={{ fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: 6 }}>
        {label}
      </Text>
      <TextInput
        placeholderTextColor={colors.textMuted}
        style={{
          height: 46,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.surface,
          color: colors.text,
          borderRadius: Radius.md,
          paddingHorizontal: Spacing.md,
          fontSize: 15,
        }}
        {...props}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: Spacing.xl },
  heading: { fontSize: 22, fontWeight: '800' },
  sub: { fontSize: 13, marginTop: 4, marginBottom: Spacing.lg },
  toggleRow: {
    flexDirection: 'row',
    borderRadius: Radius.md,
    padding: 4,
    borderWidth: 1,
    marginBottom: Spacing.md,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Radius.sm,
    alignItems: 'center',
  },
  infoBanner: {
    padding: Spacing.md,
    borderRadius: Radius.md,
    marginBottom: Spacing.md,
  },
  errorBox: {
    padding: Spacing.md,
    borderRadius: Radius.md,
    marginBottom: Spacing.md,
  },
  submitBtn: {
    height: 50,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.sm,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: Spacing.xl,
    marginBottom: Spacing.xl,
  },
});
