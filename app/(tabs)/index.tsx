import { useAuthContext } from '@/hooks/use-auth-context';
import { useTasks } from '@/hooks/use-tasks';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useCallback } from 'react';

function getDisplayName(session: ReturnType<typeof useAuthContext>['session']): string {
  if (!session?.user) return 'User';
  const meta = session.user.user_metadata as Record<string, unknown> | undefined;
  return (
    (meta?.full_name as string | undefined) ??
    (meta?.name as string | undefined) ??
    session.user.email ??
    'User'
  );
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || 'U';
}

export default function HomeScreen() {
  const { session } = useAuthContext();
  const userId = session?.user?.id;
  const { tasks, loading, error } = useTasks(userId);
  const displayName = getDisplayName(session);
  const initials = getInitials(displayName);

  const renderTaskRow = useCallback(
    ({ item }: { item: (typeof tasks)[0] }) => (
      <View style={styles.taskRow}>
        <Pressable style={styles.circleButtonOrange}>
          <MaterialIcons name="add" size={24} color="#fff" />
        </Pressable>
        <View style={styles.taskContent}>
          <ThemedText style={styles.taskTitle}>{item.title}</ThemedText>
          {item.description ? (
            <ThemedText style={styles.taskDescription}>{item.description}</ThemedText>
          ) : null}
        </View>
        <Pressable style={styles.circleButton}>
          <MaterialIcons name="remove" size={24} color="#9BA1A6" />
        </Pressable>
      </View>
    ),
    []
  );

  return (
    <ThemedView style={styles.container}>
      <View style={styles.statsBlock}>
        <View style={styles.avatarSection}>
          <View style={styles.avatar}>
            <ThemedText style={styles.avatarText}>{initials}</ThemedText>
          </View>
          <ThemedText style={styles.levelText}>Lvl. 1</ThemedText>
        </View>
        <View style={styles.statsRight}>
          <View style={styles.statRow}>
            <MaterialIcons name="favorite" size={18} color="#ef4444" />
            <ThemedText style={styles.statLabel}>Health</ThemedText>
            <ThemedText style={styles.statValue}>50 / 50</ThemedText>
            <View style={[styles.progressBar, styles.progressBarRed]} />
          </View>
          <View style={styles.statRow}>
            <MaterialIcons name="star" size={18} color="#eab308" />
            <ThemedText style={styles.statLabel}>Experience</ThemedText>
            <ThemedText style={styles.statValue}>0 / 25</ThemedText>
            <View style={[styles.progressBar, styles.progressBarYellow]} />
          </View>
          <View style={styles.unlockRow}>
            <MaterialIcons name="diamond" size={16} color="#2dd4bf" />
            <ThemedText style={styles.unlockText}>Unlock by reaching level 10</ThemedText>
          </View>
          <View style={styles.currencyRow}>
            <MaterialIcons name="monetization-on" size={18} color="#eab308" />
            <ThemedText style={styles.currencyText}>H 0</ThemedText>
            <MaterialIcons name="diamond" size={18} color="#22c55e" style={styles.currencyGem} />
            <ThemedText style={styles.currencyText}>0</ThemedText>
          </View>
        </View>
      </View>

      <View style={styles.objectivesCard}>
        <MaterialIcons name="star" size={20} color="#c084fc" style={styles.objectiveStar} />
        <MaterialIcons name="star" size={20} color="#c084fc" style={styles.objectiveStarRight} />
        <ThemedText style={styles.objectivesTitle}>Starting Objectives</ThemedText>
        <View style={styles.objectivesMeta}>
          <MaterialIcons name="monetization-on" size={18} color="#eab308" />
          <ThemedText style={styles.objectivesCoin}>100</ThemedText>
        </View>
        <ThemedText style={styles.objectivesProgress}>0/5</ThemedText>
        <View style={styles.objectivesProgressBar} />
      </View>

      {error ? (
        <ThemedText style={styles.fieldError}>{error}</ThemedText>
      ) : loading ? (
        <ActivityIndicator style={styles.loader} color="#a78bfa" />
      ) : (
        <FlatList
          data={tasks}
          keyExtractor={(item) => item.id}
          renderItem={renderTaskRow}
          ListHeaderComponent={
            <>
              <View style={styles.taskRow}>
                <Pressable style={styles.circleButton}>
                  <MaterialIcons name="add" size={24} color="#9BA1A6" />
                </Pressable>
                <View style={styles.taskContent}>
                  <ThemedText style={styles.placeholderTitle}>
                    Tap here to edit this into a bad habit you'd like to quit
                  </ThemedText>
                  <ThemedText style={styles.placeholderSub}>
                    Or delete it from the edit screen
                  </ThemedText>
                </View>
                <Pressable style={styles.circleButtonOrange}>
                  <MaterialIcons name="remove" size={24} color="#fff" />
                </Pressable>
              </View>
              <View style={styles.taskRow}>
                <Pressable style={styles.circleButtonOrange}>
                  <MaterialIcons name="add" size={24} color="#fff" />
                </Pressable>
                <View style={styles.taskContent}>
                  <ThemedText style={styles.placeholderTitle}>Add a task to Habitica</ThemedText>
                  <ThemedText style={styles.placeholderSub}>
                    Either a Habit, a Daily or a To Do
                  </ThemedText>
                </View>
                <Pressable style={styles.circleButton}>
                  <MaterialIcons name="remove" size={24} color="#9BA1A6" />
                </Pressable>
              </View>
            </>
          }
          ListEmptyComponent={null}
          contentContainerStyle={styles.listContent}
          style={styles.list}
        />
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#151718',
  },
  statsBlock: {
    flexDirection: 'row',
    padding: 16,
    gap: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  avatarSection: {
    alignItems: 'center',
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 8,
    backgroundColor: '#7c3aed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
  },
  levelText: {
    fontSize: 12,
    color: '#ECEDEE',
    marginTop: 6,
  },
  statsRight: {
    flex: 1,
    gap: 8,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statLabel: {
    fontSize: 12,
    color: '#ECEDEE',
    flex: 1,
  },
  statValue: {
    fontSize: 12,
    color: '#ECEDEE',
    marginRight: 4,
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
    width: 80,
  },
  progressBarRed: {
    backgroundColor: '#ef4444',
  },
  progressBarYellow: {
    backgroundColor: '#374151',
  },
  unlockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  unlockText: {
    fontSize: 12,
    color: '#2dd4bf',
  },
  currencyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  currencyText: {
    fontSize: 14,
    color: '#ECEDEE',
  },
  currencyGem: {
    marginLeft: 8,
  },
  objectivesCard: {
    margin: 16,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#2d2d3d',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.3)',
    minHeight: 80,
  },
  objectiveStar: {
    position: 'absolute',
    left: 12,
    top: 14,
  },
  objectiveStarRight: {
    position: 'absolute',
    right: 12,
    top: 14,
  },
  objectivesTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginTop: 4,
  },
  objectivesMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  objectivesCoin: {
    fontSize: 14,
    color: '#eab308',
  },
  objectivesProgress: {
    fontSize: 12,
    color: '#9BA1A6',
    marginTop: 4,
  },
  objectivesProgressBar: {
    height: 4,
    borderRadius: 2,
    backgroundColor: '#374151',
    marginTop: 4,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 24,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
    gap: 12,
  },
  circleButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#374151',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleButtonOrange: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f97316',
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskContent: {
    flex: 1,
  },
  taskTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#ECEDEE',
  },
  taskDescription: {
    fontSize: 13,
    color: '#9BA1A6',
    marginTop: 2,
  },
  placeholderTitle: {
    fontSize: 14,
    color: '#9BA1A6',
  },
  placeholderSub: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  fieldError: {
    fontSize: 14,
    color: '#f87171',
    padding: 16,
  },
  loader: {
    marginVertical: 24,
  },
});
