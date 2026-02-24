import { useAuthContext } from '@/hooks/use-auth-context';
import { useTasks } from '@/hooks/use-tasks';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { TaskPriority } from '@/types/supabase';

const ACCENT_ORANGE = '#f97316';
const TEXT_PRIMARY = '#ECEDEE';
const TEXT_MUTED = '#9BA1A6';
const BORDER = 'rgba(255,255,255,0.06)';

const PRIORITY_ORDER: TaskPriority[] = ['none', 'low', 'medium', 'high'];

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

export default function TaskDetailScreen() {
  const { id, listTitle } = useLocalSearchParams<{ id: string; listTitle?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { session } = useAuthContext();
  const userId = session?.user?.id;
  const { tasks, loading, updateTask, deleteTask } = useTasks(userId);

  const task = id ? tasks.find((t) => t.id === id) : null;
  const priority = (task?.priority ?? 'none') as TaskPriority;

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
        <Pressable onPress={() => router.back()} style={{ padding: 8 }} hitSlop={12}>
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
        {/* Checkbox + due date */}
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
          {dueLabel ? (
            <ThemedText style={{ fontSize: 16, color: ACCENT_ORANGE, fontWeight: '500' }}>
              {dueLabel}
            </ThemedText>
          ) : (
            <ThemedText style={{ fontSize: 16, color: TEXT_MUTED }}>No due date</ThemedText>
          )}
        </View>

        {/* Title */}
        <ThemedText
          style={{
            fontSize: 22,
            fontWeight: '700',
            color: TEXT_PRIMARY,
            marginBottom: 24,
          }}>
          {task.title}
        </ThemedText>

        {/* Description */}
        <View style={{ marginBottom: 24 }}>
          <ThemedText style={{ fontSize: 14, color: TEXT_MUTED, marginBottom: 8 }}>
            Description
          </ThemedText>
          <ThemedText style={{ fontSize: 16, color: TEXT_PRIMARY, lineHeight: 24 }}>
            {task.description?.trim() || 'No description'}
          </ThemedText>
        </View>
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
