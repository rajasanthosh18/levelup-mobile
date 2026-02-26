import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useProfile } from '@/hooks/use-profile';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const HEADER_BG = '#1a1a2e';
const ICON_COLOR = '#ECEDEE';

function getDisplayName(session: ReturnType<typeof useAuthContext>['session']): string {
  if (!session?.user) return 'User';
  const meta = session.user.user_metadata as Record<string, unknown> | undefined;
  const name =
    (meta?.full_name as string | undefined) ??
    (meta?.name as string | undefined) ??
    session.user.email ??
    'User';
  return String(name).toUpperCase();
}

export function AppHeader() {
  const insets = useSafeAreaInsets();
  const { session } = useAuthContext();
  const userId = session?.user?.id;
  const { currentStreak } = useProfile(userId);
  const displayName = getDisplayName(session);

  return (
    <View style={[styles.wrapper, { paddingTop: insets.top }]}>
      <View style={styles.bar}>
        <Pressable style={styles.iconButton} hitSlop={12}>
          <MaterialIcons name="menu" size={24} color={ICON_COLOR} />
        </Pressable>
        <Text style={styles.title} numberOfLines={1}>
          {displayName}
        </Text>
        <View style={styles.rightIcons}>
          {currentStreak > 0 && (
            <View style={styles.streakBadge} accessibilityLabel={`${currentStreak} day streak`}>
              <MaterialIcons name="whatshot" size={18} color="#f59e0b" />
              <Text style={styles.streakText}>{currentStreak}</Text>
            </View>
          )}
          <Pressable style={styles.iconButton} hitSlop={12}>
            <MaterialIcons name="search" size={24} color={ICON_COLOR} />
          </Pressable>
          <Pressable style={styles.iconButton} hitSlop={12}>
            <MaterialIcons name="tune" size={24} color={ICON_COLOR} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: HEADER_BG,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 56,
    paddingHorizontal: 8,
  },
  iconButton: {
    padding: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    textAlign: 'center',
    marginHorizontal: 8,
  },
  rightIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  streakText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#f59e0b',
  },
});
