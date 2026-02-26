import { LabelChip } from '@/components/label-chip';
import { LabelPicker } from '@/components/label-picker';
import { ListPicker } from '@/components/list-picker';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { DatePickerModal } from '@/components/date-picker-modal';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useLabels, useTaskLabels } from '@/hooks/use-labels';
import { useLists } from '@/hooks/use-lists';
import { useTasks } from '@/hooks/use-tasks';
import { useUserPenalties } from '@/hooks/use-user-penalties';
import { ActivityIndicator, Alert, Pressable, ScrollView, TextInput, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useLocalSearchParams, useRouter, useNavigation } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEffect, useRef, useState } from 'react';
import type { Database } from '@/types/supabase';
import type { TaskPriority } from '@/types/supabase';

type TaskRow = Database['public']['Tables']['tasks']['Row'];

const ACCENT_ORANGE = '#f97316';
const TEXT_PRIMARY = '#ECEDEE';
const TEXT_MUTED = '#9BA1A6';
const BORDER = 'rgba(255,255,255,0.06)';

const PRIORITY_ORDER: TaskPriority[] = ['none', 'low', 'medium', 'high'];

function getTaskPenaltyLabel(
  task: TaskRow,
  userPenalties: { id: string; name: string }[]
): string {
  if (task.penalty_id) {
    const up = userPenalties.find((p) => p.id === task.penalty_id);
    if (up) return up.name;
  }
  if (task.penalty_type) return task.penalty_type === 'custom' ? 'Custom' : task.penalty_type;
  return '';
}

function getPriorityColor(priority: string): string {
  switch (priority) {
    case 'high':
      return ACCENT_ORANGE;
    case 'medium':
      return '#fb923c';
    case 'low':
      return '#fdba74';
    default:
      return TEXT_MUTED;
  }
}

function formatDueDateLabel(iso: string | null): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dNorm = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    if (dNorm.getTime() === today.getTime()) return `Today, ${months[d.getMonth()]} ${d.getDate()}`;
    if (dNorm.getTime() === tomorrow.getTime()) return `Tomorrow, ${months[d.getMonth()]} ${d.getDate()}`;
    return `${months[d.getMonth()]} ${d.getDate()}`;
  } catch {
    return '';
  }
}

function normalizeParam(value: string | string[] | undefined): string | undefined {
  if (value == null) return undefined;
  return Array.isArray(value) ? value[0] : value;
}

export default function TaskDetailScreen() {
  const params = useLocalSearchParams<{ id: string; listTitle?: string }>();
  const id = normalizeParam(params.id);
  const listTitle = normalizeParam(params.listTitle);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { session } = useAuthContext();
  const userId = session?.user?.id;
  const { tasks, loading, updateTask, deleteTask, markPenaltyDone } = useTasks(userId);
  const { userPenalties } = useUserPenalties(userId);
  const { lists, createList } = useLists(userId);
  const { labels, createLabel } = useLabels(userId);
  const { labelIds, setLabels } = useTaskLabels(id, userId);

  const task = id ? tasks.find((t) => t.id === id) ?? null : null;
  const priority = (task?.priority ?? 'none') as TaskPriority;
  const dueDate = task?.due_date ? new Date(task.due_date) : null;
  const now = new Date();
  const isMissed = !!task && !!dueDate && dueDate < now && !task.completed;
  const hasPenalty = task && (task.penalty_id != null || task.penalty_type != null);
  const hasPendingPenalty =
    !!task && isMissed && (!!task.penalty_type || !!task.penalty_id) && !task.penalty_completed_at;

  const [editableTitle, setEditableTitle] = useState('');
  const [editableDescription, setEditableDescription] = useState('');
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [isListPickerOpen, setIsListPickerOpen] = useState(false);
  const [isLabelPickerOpen, setIsLabelPickerOpen] = useState(false);
  const [markingPenaltyTaskId, setMarkingPenaltyTaskId] = useState<string | null>(null);
  const [penaltyError, setPenaltyError] = useState<string | null>(null);

  const navigation = useNavigation();
  const saveStateRef = useRef({
    task,
    userId,
    editableTitle,
    editableDescription,
    updateTask,
  });

  useEffect(() => {
    if (task) {
      setEditableTitle(task.title);
      setEditableDescription(task.description ?? '');
    }
  }, [task?.id]);

  saveStateRef.current = {
    task,
    userId,
    editableTitle,
    editableDescription,
    updateTask,
  };

  useEffect(() => {
    const listener = navigation.addListener('beforeRemove', (e) => {
      const { task: t, userId: uid, editableTitle: tit, editableDescription: desc, updateTask: upd } =
        saveStateRef.current;
      const changed =
        t &&
        (tit.trim() !== t.title.trim() || (desc ?? '').trim() !== (t.description ?? '').trim());
      if (!changed) return;
      e.preventDefault();
      if (!tit.trim()) {
        Alert.alert('Title required', 'Task title cannot be empty.');
        return;
      }
      (async () => {
        const result = await upd(t!.id, {
          title: tit.trim(),
          description: desc?.trim() || null,
        });
        if (result.error) {
          Alert.alert('Error', result.error);
        } else {
          navigation.dispatch(e.data.action);
        }
      })();
    });
    return () => listener();
  }, [navigation]);

  const hasEdits =
    task &&
    (editableTitle.trim() !== task.title.trim() ||
      (editableDescription ?? '').trim() !== (task.description ?? '').trim());

  const saveAndBack = async () => {
    if (!task || !userId) {
      router.back();
      return;
    }
    if (hasEdits && !editableTitle.trim()) {
      Alert.alert('Title required', 'Task title cannot be empty.');
      return;
    }
    if (!hasEdits) {
      router.back();
      return;
    }
    const result = await updateTask(task.id, {
      title: editableTitle.trim(),
      description: editableDescription?.trim() || null,
    });
    if (result.error) {
      Alert.alert('Error', result.error);
    } else {
      router.back();
    }
  };

  const cyclePriority = () => {
    if (!task || !userId) return;
    const idx = PRIORITY_ORDER.indexOf(priority);
    const next = PRIORITY_ORDER[(idx + 1) % PRIORITY_ORDER.length];
    updateTask(task.id, { priority: next });
  };

  const toggleComplete = () => {
    if (!task || !userId) return;
    updateTask(task.id, { completed: !task.completed });
  };

  const handleDelete = async () => {
    if (!task || !userId) return;
    const result = await deleteTask(task.id);
    if (result.error) {
      Alert.alert('Error', result.error);
    } else {
      router.back();
    }
  };

  const showDeleteMenu = () => {
    Alert.alert('Delete task?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: handleDelete },
    ]);
  };

  const penaltyLabel = task ? getTaskPenaltyLabel(task, userPenalties) : '';

  const handleDueDateConfirm = (date: Date | null, time?: Date | null) => {
    if (!task || !userId) return;
    if (!date) {
      updateTask(task.id, { due_date: null });
      return;
    }
    const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    if (time) {
      result.setHours(time.getHours(), time.getMinutes(), 0, 0);
    }
    updateTask(task.id, { due_date: result.toISOString() });
  };

  const handlePerformPenalty = () => {
    if (!task || !userId) return;
    Alert.alert(
      'Mark penalty as done?',
      penaltyLabel ? `Did you complete "${penaltyLabel}"?` : 'Did you complete your penalty?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'I did it',
          onPress: async () => {
            setMarkingPenaltyTaskId(task.id);
            setPenaltyError(null);
            const result = await markPenaltyDone(task.id);
            setMarkingPenaltyTaskId(null);
            if (result.error) setPenaltyError(result.error);
          },
        },
      ]
    );
  };

  if (!id) {
    router.back();
    return null;
  }

  if (loading || !task) {
    return (
      <ThemedView style={{ flex: 1, backgroundColor: '#151718' }}>
        <ThemedText style={{ color: TEXT_MUTED, padding: 24 }}>
          {loading ? 'Loading...' : 'Task not found'}
        </ThemedText>
      </ThemedView>
    );
  }

  const dueLabel = formatDueDateLabel(task.due_date);

  return (
    <ThemedView
      style={{
        flex: 1,
        backgroundColor: '#151718',
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
      }}>
      {/* Header */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 8,
          paddingVertical: 12,
          borderBottomWidth: 1,
          borderBottomColor: BORDER,
        }}>
        <Pressable onPress={saveAndBack} style={{ padding: 8 }} hitSlop={12}>
          <MaterialIcons name="arrow-back" size={24} color={TEXT_PRIMARY} />
        </Pressable>
        <ThemedText
          style={{
            fontSize: 18,
            fontWeight: '600',
            color: TEXT_PRIMARY,
            flex: 1,
            textAlign: 'center',
          }}
          numberOfLines={1}>
          {listTitle ?? 'Task'}
        </ThemedText>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Pressable onPress={cyclePriority} style={{ padding: 8 }} hitSlop={12}>
            <MaterialIcons name="flag" size={24} color={getPriorityColor(priority)} />
          </Pressable>
          <Pressable onPress={showDeleteMenu} style={{ padding: 8 }} hitSlop={12}>
            <MaterialIcons name="more-vert" size={24} color={TEXT_PRIMARY} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 20, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}>
        {/* Checkbox + due date (tappable to open date picker) */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            marginBottom: 16,
          }}>
          <Pressable onPress={toggleComplete} style={{ padding: 0 }}>
            {task.completed ? (
              <MaterialIcons name="check-box" size={28} color="#22c55e" />
            ) : (
              <MaterialIcons name="check-box-outline-blank" size={28} color={TEXT_MUTED} />
            )}
          </Pressable>
          <Pressable
            onPress={() => setDatePickerVisible(true)}
            style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}
            hitSlop={{ top: 8, bottom: 8, left: 0, right: 8 }}>
            <MaterialIcons
              name="event"
              size={20}
              color={dueLabel ? ACCENT_ORANGE : TEXT_MUTED}
            />
            {dueLabel ? (
              <ThemedText style={{ fontSize: 16, color: ACCENT_ORANGE, fontWeight: '500' }}>
                {dueLabel}
              </ThemedText>
            ) : (
              <ThemedText style={{ fontSize: 16, color: TEXT_MUTED }}>No due</ThemedText>
            )}
          </Pressable>
        </View>

        <DatePickerModal
          visible={datePickerVisible}
          initialDate={dueDate}
          onConfirm={handleDueDateConfirm}
          onClose={() => setDatePickerVisible(false)}
        />

        {/* Title (editable) */}
        <TextInput
          value={editableTitle}
          onChangeText={setEditableTitle}
          placeholder="Task title"
          placeholderTextColor={TEXT_MUTED}
          style={{
            fontSize: 22,
            fontWeight: '700',
            color: TEXT_PRIMARY,
            marginBottom: 24,
            padding: 0,
          }}
          editable={true}
        />

        {/* Description (editable, no label) */}
        <TextInput
          value={editableDescription}
          onChangeText={setEditableDescription}
          placeholder="Add notes…"
          placeholderTextColor={TEXT_MUTED}
          multiline
          style={{
            fontSize: 16,
            color: TEXT_PRIMARY,
            lineHeight: 24,
            minHeight: 120,
            textAlignVertical: 'top',
            padding: 0,
          }}
          editable={true}
        />

        {/* List row */}
        <Pressable
          onPress={() => {
            setIsListPickerOpen((v) => !v);
            if (isLabelPickerOpen) setIsLabelPickerOpen(false);
          }}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            marginTop: 24,
            paddingVertical: 12,
            paddingHorizontal: 0,
            gap: 12,
          }}
          accessibilityRole="button"
          accessibilityLabel={`List: ${task.list_id == null ? 'Inbox' : lists.find((l) => l.id === task.list_id)?.name ?? 'List'}`}>
          <MaterialIcons name="format-list-bulleted" size={24} color={TEXT_MUTED} />
          <ThemedText style={{ fontSize: 16, color: TEXT_PRIMARY, flex: 1 }}>
            {task.list_id == null
              ? 'Inbox'
              : lists.find((l) => l.id === task.list_id)?.name ?? 'List'}
          </ThemedText>
          <MaterialIcons name="chevron-right" size={24} color={TEXT_MUTED} />
        </Pressable>
        <ListPicker
          open={isListPickerOpen}
          onClose={() => setIsListPickerOpen(false)}
          lists={lists}
          selectedListId={task.list_id}
          onSelect={(listId) => {
            if (task && userId) updateTask(task.id, { list_id: listId });
            setIsListPickerOpen(false);
          }}
          userId={userId}
          onCreateList={async (input) => {
            const res = await createList(input);
            if (res.id) {
              if (task && userId) updateTask(task.id, { list_id: res.id });
              setIsListPickerOpen(false);
            }
            return res;
          }}
        />

        {/* Labels row */}
        <Pressable
          onPress={() => {
            setIsLabelPickerOpen((v) => !v);
            if (isListPickerOpen) setIsListPickerOpen(false);
          }}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            marginTop: 8,
            paddingVertical: 12,
            paddingHorizontal: 0,
            gap: 12,
          }}
          accessibilityRole="button"
          accessibilityLabel={`Labels: ${labelIds.length} selected`}>
          <MaterialIcons name="label-outline" size={24} color={TEXT_MUTED} />
          <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {labelIds.length === 0 ? (
              <ThemedText style={{ fontSize: 16, color: TEXT_MUTED }}>No labels</ThemedText>
            ) : (
              labelIds.map((labelId) => {
                const label = labels.find((l) => l.id === labelId);
                return label ? (
                  <LabelChip key={label.id} name={label.name} color={label.color} size="md" />
                ) : null;
              })
            )}
          </View>
          <MaterialIcons name="chevron-right" size={24} color={TEXT_MUTED} />
        </Pressable>
        <LabelPicker
          open={isLabelPickerOpen}
          onClose={() => setIsLabelPickerOpen(false)}
          labels={labels}
          selectedLabelIds={labelIds}
          onSelect={(newIds) => {
            setLabels(newIds);
          }}
          userId={userId}
          onCreateLabel={async (input) => {
            const res = await createLabel(input);
            if (res.id) {
              setLabels([...labelIds, res.id]);
              setIsLabelPickerOpen(false);
            }
            return res;
          }}
        />

        {/* Penalty card: show when task has penalty_id or penalty_type */}
        {hasPenalty && (
          <View
            style={{
              marginTop: 24,
              paddingTop: 16,
              padding: 16,
              borderRadius: 12,
              overflow: 'hidden' as const,
              backgroundColor: '#1f2937',
              borderTopWidth: 1,
              borderTopColor: BORDER,
            }}
            accessibilityRole="summary"
            accessibilityLabel={
              hasPendingPenalty
                ? `Penalty: ${penaltyLabel}. You missed this, complete your penalty.`
                : `Penalty: ${penaltyLabel}. Completed.`
            }>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <MaterialIcons name="fitness-center" size={20} color="#a78bfa" />
              <ThemedText style={{ fontSize: 12, fontWeight: '700', color: TEXT_MUTED, letterSpacing: 0.5 }}>
                PENALTY
              </ThemedText>
            </View>
            <ThemedText style={{ fontSize: 16, fontWeight: '600', color: TEXT_PRIMARY, marginBottom: 6 }}>
              If I miss: {penaltyLabel}
            </ThemedText>
            {hasPendingPenalty ? (
              <ThemedText style={{ fontSize: 14, color: TEXT_MUTED, marginBottom: 12 }}>
                You missed this — complete your penalty
              </ThemedText>
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <MaterialIcons name="check-circle" size={18} color="#22c55e" />
                <ThemedText style={{ fontSize: 14, color: '#22c55e', fontWeight: '500' }}>
                  {task.penalty_completed_at
                    ? `Completed on ${formatDueDateLabel(task.penalty_completed_at)}`
                    : 'Completed'}
                </ThemedText>
              </View>
            )}
            {hasPendingPenalty && (
              <Pressable
                onPress={handlePerformPenalty}
                disabled={markingPenaltyTaskId === task?.id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  paddingVertical: 12,
                  paddingHorizontal: 16,
                  borderRadius: 12,
                  alignSelf: 'flex-start',
                  backgroundColor: markingPenaltyTaskId === task?.id ? '#1e3a5f' : '#38bdf8',
                }}
                accessibilityRole="button"
                accessibilityLabel="Mark penalty as done"
                accessibilityState={{ disabled: markingPenaltyTaskId === task?.id }}>
                {markingPenaltyTaskId === task?.id ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <MaterialIcons name="check-circle" size={20} color="#fff" />
                )}
                <ThemedText style={{ fontSize: 14, fontWeight: '600', color: '#fff' }}>
                  I did it
                </ThemedText>
              </Pressable>
            )}
            {penaltyError ? (
              <ThemedText style={{ fontSize: 13, color: '#f87171', marginTop: 8 }}>{penaltyError}</ThemedText>
            ) : null}
          </View>
        )}
      </ScrollView>

      {/* Bottom bar */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'flex-start',
          paddingHorizontal: 20,
          paddingVertical: 12,
          gap: 24,
          borderTopWidth: 1,
          borderTopColor: BORDER,
        }}>
        <Pressable style={{ padding: 4 }}>
          <MaterialIcons name="label-outline" size={24} color={TEXT_MUTED} />
        </Pressable>
        <Pressable style={{ padding: 4 }}>
          <MaterialIcons name="format-list-bulleted" size={24} color={TEXT_MUTED} />
        </Pressable>
        <Pressable style={{ padding: 4 }}>
          <MaterialIcons name="attach-file" size={24} color={TEXT_MUTED} />
        </Pressable>
      </View>
    </ThemedView>
  );
}
