import { useAuthContext } from '@/hooks/use-auth-context';
import { usePendingPenalties } from '@/hooks/use-pending-penalties';
import { useTasks } from '@/hooks/use-tasks';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCallback, useState } from 'react';
import { useRouter } from 'expo-router';
import type { Database } from '@/types/supabase';

type TaskRow = Database['public']['Tables']['tasks']['Row'];

const PENALTY_LABELS: Record<string, string> = {
  push_ups: 'Push-ups',
  squats: 'Squats',
  plank_sec: 'Plank',
  burpees: 'Burpees',
  custom: 'Custom',
};

function formatPenaltyLabel(task: TaskRow): string {
  const type = task.penalty_type ?? 'custom';
  return PENALTY_LABELS[type] ?? type;
}

function formatDueDate(iso: string | null): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[d.getMonth()]} ${d.getDate()}`;
  } catch {
    return '';
  }
}

export default function PenaltiesScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { session } = useAuthContext();
  const userId = session?.user?.id;
  const { pendingPenalties, loading, error, refetch } = usePendingPenalties(userId);
  const { markPenaltyDone } = useTasks(userId);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [markError, setMarkError] = useState<string | null>(null);

  const handleMarkDone = useCallback(
    (task: TaskRow) => {
      if (!userId) return;
      Alert.alert(
        'Mark penalty as done?',
        `Did you complete "${formatPenaltyLabel(task)}" for "${task.title}"?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'I did it',
            onPress: async () => {
              setMarkingId(task.id);
              setMarkError(null);
              const result = await markPenaltyDone(task.id);
              setMarkingId(null);
              if (result.error) {
                setMarkError(result.error);
              }
            },
          },
        ]
      );
    },
    [userId, markPenaltyDone]
  );

  const openTaskDetail = useCallback(
    (taskId: string) => {
      router.push({ pathname: '/task/[id]' as const, params: { id: taskId, listTitle: 'Penalties' } });
    },
    [router]
  );

  if (error) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="subtitle" style={styles.title}>
          Penalties
        </ThemedText>
        <ThemedText style={styles.fieldError}>{error}</ThemedText>
        <Pressable style={styles.retryBtn} onPress={() => refetch()}>
          <ThemedText style={styles.retryBtnText}>Retry</ThemedText>
        </Pressable>
      </ThemedView>
    );
  }

  if (loading) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="subtitle" style={styles.title}>
          Penalties
        </ThemedText>
        <ActivityIndicator style={styles.loader} color="#a78bfa" />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}>
        <ThemedText type="subtitle" style={styles.title}>
          Penalties
        </ThemedText>
        <ThemedText style={styles.subtitle}>
          Tasks you missed — do the penalty to clear them.
        </ThemedText>

        {markError ? (
          <ThemedText style={styles.fieldError}>{markError}</ThemedText>
        ) : null}

        <View style={styles.card}>
          {pendingPenalties.length === 0 ? (
            <ThemedText style={styles.emptyCard}>No penalties to perform</ThemedText>
          ) : (
            pendingPenalties.map((item) => (
              <View key={item.id} style={styles.taskRow}>
                <Pressable
                  style={styles.taskContent}
                  onPress={() => openTaskDetail(item.id)}>
                  <ThemedText style={styles.taskTitle}>{item.title}</ThemedText>
                  <ThemedText style={styles.taskDate}>
                    Due: {formatDueDate(item.due_date)}
                  </ThemedText>
                  <ThemedText style={styles.penaltyBadge}>
                    {formatPenaltyLabel(item)}
                  </ThemedText>
                </Pressable>
                <Pressable
                  style={[
                    styles.markDoneBtn,
                    markingId === item.id && styles.markDoneBtnDisabled,
                  ]}
                  onPress={() => handleMarkDone(item)}
                  disabled={markingId === item.id}>
                  {markingId === item.id ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <>
                      <MaterialIcons name="check-circle" size={20} color="#fff" />
                      <ThemedText style={styles.markDoneBtnText}>I did it</ThemedText>
                    </>
                  )}
                </Pressable>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  title: {
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#9BA1A6',
    marginBottom: 16,
  },
  card: {
    backgroundColor: '#1f2937',
    borderRadius: 12,
    overflow: 'hidden',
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
  taskContent: {
    flex: 1,
  },
  taskTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#ECEDEE',
  },
  taskDate: {
    fontSize: 13,
    color: '#9BA1A6',
    marginTop: 2,
  },
  penaltyBadge: {
    fontSize: 13,
    color: '#a78bfa',
    marginTop: 4,
  },
  markDoneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: '#38bdf8',
  },
  markDoneBtnDisabled: {
    opacity: 0.7,
  },
  markDoneBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  emptyCard: {
    fontSize: 14,
    color: '#9BA1A6',
    padding: 20,
    textAlign: 'center',
  },
  fieldError: {
    fontSize: 14,
    color: '#f87171',
    marginBottom: 12,
  },
  retryBtn: {
    alignSelf: 'flex-start',
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: '#1f2937',
    borderRadius: 10,
  },
  retryBtnText: {
    fontSize: 14,
    color: '#38bdf8',
  },
  loader: {
    marginVertical: 24,
  },
});
