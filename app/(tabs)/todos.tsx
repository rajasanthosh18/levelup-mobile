import { CreateTaskForm } from '@/components/create-task-form';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useLists } from '@/hooks/use-lists';
import { useTasks } from '@/hooks/use-tasks';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const INBOX_COLOR = '#a78bfa';

export default function TodosScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { session } = useAuthContext();
  const userId = session?.user?.id;
  const { lists, loading: listsLoading, createList } = useLists(userId);
  const { tasks, loading: tasksLoading, createTask } = useTasks(userId);
  const [createTaskModalVisible, setCreateTaskModalVisible] = useState(false);
  const [newListModalVisible, setNewListModalVisible] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [creatingList, setCreatingList] = useState(false);
  const [listError, setListError] = useState<string | null>(null);

  const inboxCount = useMemo(
    () => tasks.filter((t) => !t.list_id && !t.completed).length,
    [tasks]
  );
  const listCounts = useMemo(() => {
    const map: Record<string, number> = {};
    lists.forEach((list) => {
      map[list.id] = tasks.filter((t) => t.list_id === list.id && !t.completed).length;
    });
    return map;
  }, [lists, tasks]);

  const handleOpenList = (id: string) => {
    router.push({ pathname: '/list/[id]' as const, params: { id } });
  };

  const handleCreateList = async () => {
    const name = newListName.trim();
    if (!name || !userId) return;
    setCreatingList(true);
    setListError(null);
    const result = await createList({ name });
    setCreatingList(false);
    if (result.error) {
      setListError(result.error);
      return;
    }
    setNewListName('');
    setNewListModalVisible(false);
    if (result.id) handleOpenList(result.id);
  };

  const loading = listsLoading || tasksLoading;

  if (loading) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="subtitle" style={styles.title}>
          To Do&apos;s
        </ThemedText>
        <ActivityIndicator style={styles.loader} color={INBOX_COLOR} />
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
          To Do&apos;s
        </ThemedText>

        <Pressable
          style={styles.card}
          onPress={() => handleOpenList('inbox')}
          accessibilityRole="button"
          accessibilityLabel={`Inbox, ${inboxCount} tasks`}>
          <View style={[styles.cardColorDot, { backgroundColor: INBOX_COLOR }]} />
          <View style={styles.cardContent}>
            <ThemedText style={styles.cardTitle}>Inbox</ThemedText>
            <ThemedText style={styles.cardCount}>{inboxCount} tasks</ThemedText>
          </View>
          <MaterialIcons name="chevron-right" size={24} color="#9BA1A6" />
        </Pressable>

        {lists.map((list) => (
          <Pressable
            key={list.id}
            style={styles.card}
            onPress={() => handleOpenList(list.id)}
            accessibilityRole="button"
            accessibilityLabel={`${list.name}, ${listCounts[list.id] ?? 0} tasks`}>
            <View style={[styles.cardColorDot, { backgroundColor: list.color }]} />
            <View style={styles.cardContent}>
              <ThemedText style={styles.cardTitle}>{list.name}</ThemedText>
              <ThemedText style={styles.cardCount}>
                {listCounts[list.id] ?? 0} tasks
              </ThemedText>
            </View>
            <MaterialIcons name="chevron-right" size={24} color="#9BA1A6" />
          </Pressable>
        ))}

        <Pressable
          style={styles.newListRow}
          onPress={() => setNewListModalVisible(true)}
          accessibilityRole="button"
          accessibilityLabel="Create new list">
          <MaterialIcons name="add" size={24} color={INBOX_COLOR} />
          <ThemedText style={styles.newListText}>New List</ThemedText>
        </Pressable>
      </ScrollView>

      <Pressable
        style={[styles.fab, { bottom: insets.bottom + 72, backgroundColor: INBOX_COLOR }]}
        onPress={() => setCreateTaskModalVisible(true)}
        accessibilityRole="button"
        accessibilityLabel="Add task">
        <MaterialIcons name="add" size={32} color="#fff" />
      </Pressable>

      <Modal
        visible={createTaskModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setCreateTaskModalVisible(false)}>
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setCreateTaskModalVisible(false)}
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
                  onPress={() => setCreateTaskModalVisible(false)}>
                  <MaterialIcons name="close" size={24} color="#ECEDEE" />
                </Pressable>
              </View>
              <CreateTaskForm
                onCreate={createTask}
                onSuccess={() => setCreateTaskModalVisible(false)}
                showError
                autoFocus
                compact
                userId={userId}
                keyboardManagedByParent
              />
            </Pressable>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      <Modal
        visible={newListModalVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setNewListModalVisible(false)}>
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setNewListModalVisible(false)}
        />
        <View style={styles.modalCenterWrap}>
          <Pressable
            style={styles.newListModalBox}
            onPress={(e) => e.stopPropagation()}>
            <ThemedText style={styles.newListModalTitle}>New List</ThemedText>
            <TextInput
              style={styles.newListInput}
              placeholder="List name"
              placeholderTextColor="#94a3b8"
              value={newListName}
              onChangeText={(t) => {
                setNewListName(t);
                setListError(null);
              }}
              editable={!creatingList}
              autoFocus
            />
            {listError ? (
              <ThemedText style={styles.newListError}>{listError}</ThemedText>
            ) : null}
            <View style={styles.newListModalActions}>
              <Pressable
                style={styles.newListModalButton}
                onPress={() => setNewListModalVisible(false)}>
                <ThemedText style={styles.newListModalCancel}>Cancel</ThemedText>
              </Pressable>
              <Pressable
                style={[styles.newListModalButton, styles.newListModalButtonPrimary]}
                onPress={handleCreateList}
                disabled={!newListName.trim() || creatingList}>
                <ThemedText style={styles.newListModalCreate}>
                  {creatingList ? 'Creating…' : 'Create'}
                </ThemedText>
              </Pressable>
            </View>
          </Pressable>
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
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1f2937',
    borderRadius: 12,
    marginBottom: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 12,
  },
  cardColorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  cardContent: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ECEDEE',
  },
  cardCount: {
    fontSize: 13,
    color: '#9BA1A6',
    marginTop: 2,
  },
  newListRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginTop: 8,
  },
  newListText: {
    fontSize: 15,
    color: '#a78bfa',
    fontWeight: '500',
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
  modalCenterWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  newListModalBox: {
    backgroundColor: '#1f2937',
    borderRadius: 16,
    padding: 20,
    width: '100%',
    maxWidth: 320,
  },
  newListModalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ECEDEE',
    marginBottom: 12,
  },
  newListInput: {
    backgroundColor: '#151718',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: '#ECEDEE',
    borderWidth: 1,
    borderColor: '#374151',
  },
  newListError: {
    fontSize: 13,
    color: '#f87171',
    marginTop: 8,
  },
  newListModalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 16,
  },
  newListModalButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  newListModalButtonPrimary: {},
  newListModalCancel: {
    fontSize: 15,
    color: '#9BA1A6',
  },
  newListModalCreate: {
    fontSize: 15,
    color: '#a78bfa',
    fontWeight: '600',
  },
  loader: {
    marginVertical: 24,
  },
});
