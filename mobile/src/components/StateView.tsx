import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { AlertCircle, Inbox } from 'lucide-react-native';
import { useTheme } from '@/src/context/ThemeContext';
import { Radius, Spacing } from '@/src/constants/theme';

interface StateViewProps {
  mode: 'loading' | 'empty' | 'error';
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export function StateView({ mode, title, message, onRetry }: StateViewProps) {
  const { colors } = useTheme();

  if (mode === 'loading') {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.message, { color: colors.textMuted, marginTop: Spacing.md }]}>
          {message || 'Loading...'}
        </Text>
      </View>
    );
  }

  const isError = mode === 'error';

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.iconWrap,
          { backgroundColor: isError ? colors.dangerSoft : colors.accentSoft },
        ]}
      >
        {isError ? (
          <AlertCircle size={28} color={colors.danger} />
        ) : (
          <Inbox size={28} color={colors.primary} />
        )}
      </View>
      <Text style={[styles.title, { color: colors.text }]}>
        {title || (isError ? 'Something went wrong' : 'Nothing here yet')}
      </Text>
      {message ? (
        <Text style={[styles.message, { color: colors.textMuted }]}>{message}</Text>
      ) : null}
      {onRetry ? (
        <Pressable
          onPress={onRetry}
          style={[styles.retryBtn, { backgroundColor: colors.primary }]}
        >
          <Text style={[styles.retryText, { color: colors.white }]}>Try Again</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxl,
    minHeight: 220,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  message: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  retryBtn: {
    marginTop: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.md,
  },
  retryText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
