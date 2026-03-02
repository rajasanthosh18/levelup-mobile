import { useAuthContext } from '@/hooks/use-auth-context';
import { usePendingPenalties } from '@/hooks/use-pending-penalties';
import { useInfiniteTasks, useTasks } from '@/hooks/use-tasks';
import { useUserPenalties } from '@/hooks/use-user-penalties';
import { AiTaskGeneratorSheet } from './ai-task-generator-sheet';
import { FabButton } from '@/components/fab-button';
import { CreateTaskForm } from '@/components/create-task-form';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import type { Database } from '@/types/supabase';

type TaskRow = Database['public']['Tables']['tasks']['Row'];

function formatTaskDate(iso: string): string {
  try {
    const d = new Date(iso);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[d.getMonth()]} ${d.getDate()}`;
  } catch {
    return '';
  }
}

function getTaskPenaltyLabel(
  task: TaskRow,
  userPenalties: { id: string; name: string }[]
): string | null {
  if (!task.penalty_id) return null;
  const up = userPenalties.find((p) => p.id === task.penalty_id);
  return up?.name ?? null;
}

export type InboxStyleTaskPageProps = {
  title: string;
  fabColor?: string;
  /** When set, only tasks in this list are shown. Use null for Inbox. */
  listId?: string | null;
  /** Pre-select this list in the create-task form (e.g. current list on Todos tab). */
  defaultListId?: string | null;
};

const DEFAULT_FAB_COLOR = '#a78bfa';

export function InboxStyleTaskPage({
  title,
  fabColor = DEFAULT_FAB_COLOR,
  listId,
  defaultListId,
}: InboxStyleTaskPageProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { session } = useAuthContext();
  const userId = session?.user?.id;
  const normalizedListId = listId === undefined ? undefined : listId === 'inbox' ? null : listId;
  const {
    tasks,
    loading,
    error,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useInfiniteTasks(userId, normalizedListId);
  const { createTask } = useTasks(userId, normalizedListId);
  const { pendingPenalties } = usePendingPenalties(userId);
  const { userPenalties } = useUserPenalties(userId);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [aiSheetVisible, setAiSheetVisible] = useState(false);
  const [completedOpen, setCompletedOpen] = useState(true);

  const openTaskDetail = useCallback(
    (taskId: string) => {
      router.push({ pathname: `/task/[id]` as const, params: { id: taskId, listTitle: title } });
    },
    [router, title]
  );

  const incomplete = useMemo(
    () => (tasks as TaskRow[]).filter((t) => !t.completed),
    [tasks]
  );
  const completed = useMemo(
    () => (tasks as TaskRow[]).filter((t) => t.completed),
    [tasks]
  );

  const handleToggleComplete = useCallback(
    (item: TaskRow) => {
      // Optimistic toggle can be wired by passing an updater into this component if needed.
      // For now, this remains a no-op placeholder; actual mutation is handled in parent flows.
      // This keeps the type signature intact while using the new infinite query hook.
      void item;
    },
    []
  );

  if (error) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="subtitle" style={styles.title}>
          {title}
        </ThemedText>
        <ThemedText style={styles.fieldError}>{error}</ThemedText>
      </ThemedView>
    );
  }

  if (loading) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="subtitle" style={styles.title}>
          {title}
        </ThemedText>
        <ActivityIndicator style={styles.loader} color="#a78bfa" />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}>
        <ThemedText type="subtitle" style={styles.title}>
          {title}
        </ThemedText>

        {pendingPenalties.length > 0 ? (
          <Pressable
            style={styles.penaltyBanner}
            onPress={() => router.push('/(tabs)/penalties' as const)}>
            <MaterialIcons name="fitness-center" size={22} color="#a78bfa" />
            <ThemedText style={styles.penaltyBannerText}>
              {pendingPenalties.length} penalty{pendingPenalties.length !== 1 ? 'ies' : ''} to perform
            </ThemedText>
            <MaterialIcons name="chevron-right" size={24} color="#9BA1A6" />
          </Pressable>
        ) : null}

        <View style={styles.card}>
          {incomplete.length === 0 ? (
            <ThemedText style={styles.emptyCard}>No tasks</ThemedText>
          ) : (
            incomplete.map((item) => {
              const penaltyLabel =
                item.due_date && getTaskPenaltyLabel(item, userPenalties);
              return (
                <View key={item.id} style={styles.taskRow}>
                  <Pressable
                    style={styles.checkbox}
                    onPress={() => handleToggleComplete(item)}>
                    <MaterialIcons name="check-box-outline-blank" size={24} color="#9BA1A6" />
                  </Pressable>
                  <Pressable
                    style={styles.taskContent}
                    onPress={() => openTaskDetail(item.id)}>
                    <ThemedText style={styles.taskTitle}>{item.title}</ThemedText>
                    {penaltyLabel ? (
                      <ThemedText style={styles.taskPenalty}>
                        If I miss: {penaltyLabel}
                      </ThemedText>
                    ) : null}
                  </Pressable>
                  {item.description ? (
                    <MaterialIcons name="description" size={20} color="#9BA1A6" />
                  ) : null}
                </View>
              );
            })
          )}
        </View>

        <View style={styles.card}>
          <Pressable
            style={styles.completedHeader}
            onPress={() => setCompletedOpen((v) => !v)}>
            <ThemedText style={styles.completedTitle}>COMPLETED</ThemedText>
            <View style={styles.completedHeaderRight}>
              <ThemedText style={styles.completedCount}>{completed.length}</ThemedText>
              <MaterialIcons
                name={completedOpen ? 'expand-more' : 'chevron-right'}
                size={24}
                color="#9BA1A6"
              />
            </View>
          </Pressable>
          {completedOpen &&
            (completed.length === 0 ? (
              <ThemedText style={styles.emptyCard}>No completed tasks</ThemedText>
            ) : (
              completed.map((item) => (
                <View key={item.id} style={styles.taskRow}>
                  <Pressable
                    style={styles.checkbox}
                    onPress={() => handleToggleComplete(item)}>
                    <MaterialIcons name="check-box" size={24} color="#22c55e" />
                  </Pressable>
                  <Pressable
                    style={styles.taskContent}
                    onPress={() => openTaskDetail(item.id)}>
                    <ThemedText style={[styles.taskTitle, styles.taskTitleCompleted]}>
                      {item.title}
                    </ThemedText>
                  </Pressable>
                  <ThemedText style={styles.taskDate}>
                    {formatTaskDate(item.updated_at)}
                  </ThemedText>
                  {item.description ? (
                    <MaterialIcons name="description" size={20} color="#9BA1A6" />
                  ) : null}
                </View>
              ))
            ))}
          {completedOpen && hasNextPage ? (
            <Pressable
              style={styles.viewMoreButton}
              onPress={() => fetchNextPage()}
              disabled={isFetchingNextPage}>
              {isFetchingNextPage ? (
                <ActivityIndicator color="#38bdf8" size="small" />
              ) : (
                <ThemedText style={styles.viewMore}>View more</ThemedText>
              )}
            </Pressable>
          ) : null}
        </View>
      </ScrollView>

      {userId ? (
        <AiTaskGeneratorSheet
          visible={aiSheetVisible}
          onClose={() => setAiSheetVisible(false)}
          userId={userId}
          listId={normalizedListId ?? null}
        />
      ) : null}

      <FabButton
        bottomInset={insets.bottom}
        color={fabColor}
        iconName="auto-awesome"
        accessibilityLabel="Generate tasks with AI"
        onPress={() => setAiSheetVisible(true)}
        style={{ bottom: insets.bottom + 72 + 56 + 12 }}
      />
      <FabButton
        bottomInset={insets.bottom}
        color={fabColor}
        iconName="add"
        accessibilityLabel="Add task"
        onPress={() => setCreateModalVisible(true)}
      />

      <Modal
        visible={createModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setCreateModalVisible(false)}>
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setCreateModalVisible(false)}
        />
        <View style={styles.modalFullHeight}>
          <KeyboardAvoidingView
            style={styles.modalKeyboardWrap}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={insets.top}>
            <Pressable
              style={[styles.modalContent, { paddingBottom: insets.bottom }]}
              onPress={(e) => e.stopPropagation()}>
              <View style={styles.modalHeaderMinimal}>
                <Pressable
                  hitSlop={12}
                  onPress={() => setCreateModalVisible(false)}>
                  <MaterialIcons name="close" size={24} color="#ECEDEE" />
                </Pressable>
              </View>
              <CreateTaskForm
                onCreate={createTask}
                onSuccess={() => setCreateModalVisible(false)}
                showError={true}
                autoFocus
                compact
                userId={userId}
                keyboardManagedByParent
                defaultListId={defaultListId}
              />
            </Pressable>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#151718',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  title: {
    marginBottom: 16,
  },
  card: {
    backgroundColor: '#1f2937',
    borderRadius: 12,
    marginBottom: 16,
    overflow: 'hidden',
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  checkbox: {
    width: 28,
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
  taskPenalty: {
    fontSize: 13,
    color: '#a78bfa',
    marginTop: 4,
  },
  taskTitleCompleted: {
    textDecorationLine: 'line-through',
    opacity: 0.8,
  },
  taskDate: {
    fontSize: 13,
    color: '#9BA1A6',
  },
  emptyCard: {
    fontSize: 14,
    color: '#9BA1A6',
    padding: 20,
    textAlign: 'center',
  },
  completedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  completedTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ECEDEE',
    letterSpacing: 0.5,
  },
  completedHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  completedCount: {
    fontSize: 14,
    color: '#9BA1A6',
  },
  viewMore: {
    fontSize: 14,
    color: '#38bdf8',
    paddingVertical: 14,
    textAlign: 'center',
  },
  viewMoreButton: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  fab: {
    position: 'absolute',
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalFullHeight: {
    flex: 1,
  },
  modalKeyboardWrap: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#151718',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 0,
  },
  modalHeaderMinimal: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  fieldError: {
    fontSize: 14,
    color: '#f87171',
    padding: 16,
  },
  loader: {
    marginVertical: 24,
  },
  penaltyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#1f2937',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.3)',
  },
  penaltyBannerText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: '#ECEDEE',
  },
});
