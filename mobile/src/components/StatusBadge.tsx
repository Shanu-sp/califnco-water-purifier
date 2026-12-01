import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/src/context/ThemeContext';
import { Radius, Spacing } from '@/src/constants/theme';

interface StatusBadgeProps {
  status: string;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const { colors } = useTheme();
  const normalized = status.toLowerCase();

  let bg = colors.accentSoft;
  let fg = colors.primary;

  if (['approved', 'delivered', 'completed', 'paid'].includes(normalized)) {
    bg = colors.successSoft;
    fg = colors.success;
  } else if (['pending', 'placed', 'requested', 'scheduled'].includes(normalized)) {
    bg = colors.warningSoft;
    fg = colors.warning;
  } else if (['rejected', 'cancelled', 'failed'].includes(normalized)) {
    bg = colors.dangerSoft;
    fg = colors.danger;
  }

  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.text, { color: fg }]}>{status.replace(/_/g, ' ').toUpperCase()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: Radius.full,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
});
