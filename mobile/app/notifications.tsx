import React, { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Bell } from 'lucide-react-native';
import { AppNotification } from '@/src/types';
import { useAuth } from '@/src/context/AuthContext';
import { useTheme } from '@/src/context/ThemeContext';
import { markNotificationRead, subscribeUserNotifications } from '@/src/services/firestore';
import { StateView } from '@/src/components/StateView';
import { Radius, Spacing } from '@/src/constants/theme';
import { formatTimestamp } from '@/src/utils/format';

export default function NotificationsScreen() {
  const { colors } = useTheme();
  const { firebaseUser } = useAuth();
  const [notifs, setNotifs] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firebaseUser) {
      setLoading(false);
      return;
    }
    const unsub = subscribeUserNotifications(firebaseUser.uid, (list) => {
      setNotifs(list);
      setLoading(false);
    });
    return unsub;
  }, [firebaseUser]);

  if (!firebaseUser) {
    return (
      <StateView
        mode="empty"
        title="Sign in for alerts"
        message="Order updates and dealer approvals appear here."
      />
    );
  }

  if (loading) return <StateView mode="loading" message="Loading alerts..." />;

  if (notifs.length === 0) {
    return (
      <StateView
        mode="empty"
        title="No notifications yet"
        message="Order confirmations and status updates will show up here."
      />
    );
  }

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: colors.background }}
      data={notifs}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.list}
      renderItem={({ item }) => (
        <Pressable
          onPress={() => {
            if (!item.read) markNotificationRead(item.id).catch(() => {});
          }}
          style={[
            styles.card,
            {
              backgroundColor: item.read ? colors.card : colors.accentSoft,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={styles.row}>
            <Bell size={16} color={colors.primary} />
            <Text style={[styles.title, { color: colors.text }]}>{item.title}</Text>
          </View>
          <Text style={[styles.body, { color: colors.textMuted }]}>{item.body}</Text>
          <Text style={[styles.time, { color: colors.textMuted }]}>
            {formatTimestamp(item.createdAt)}
          </Text>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: Spacing.lg },
  card: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  title: { fontSize: 14, fontWeight: '700', flex: 1 },
  body: { fontSize: 13, marginTop: 4, lineHeight: 18 },
  time: { fontSize: 11, marginTop: 6 },
});
