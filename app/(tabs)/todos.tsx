import { BottomSheetModal } from '@/components/bottom-sheet-modal';
import { InboxStyleTaskPage } from '@/components/inbox-style-task-page';
import { ScreenLayout } from '@/components/screen-layout';
import { ThemedText } from '@/components/themed-text';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useLists } from '@/hooks/use-lists';
import { useTodosListStore } from '@/stores/todos-list-store';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

const INBOX_COLOR = '#a78bfa';
const INBOX_TITLE = 'Inbox';

export default function TodosScreen() {
  const { session } = useAuthContext();
  const userId = session?.user?.id;
  const { lists, createList } = useLists(userId);
  const { selectedListId, setSelectedListId, hydrate, hydrated } = useTodosListStore();

  const [switcherSheetVisible, setSwitcherSheetVisible] = useState(false);
  const [newListModalVisible, setNewListModalVisible] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [creatingList, setCreatingList] = useState(false);
  const [listError, setListError] = useState<string | null>(null);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const effectiveListId = useMemo(() => {
    if (!hydrated) return 'inbox';
    const id = selectedListId ?? 'inbox';
    if (id === 'inbox') return 'inbox';
    const exists = lists.some((l) => l.id === id);
    return exists ? id : 'inbox';
  }, [selectedListId, lists, hydrated]);

  const currentList = useMemo(
    () => (effectiveListId === 'inbox' ? null : lists.find((l) => l.id === effectiveListId)),
    [effectiveListId, lists]
  );

  const displayTitle = effectiveListId === 'inbox' ? INBOX_TITLE : (currentList?.name ?? INBOX_TITLE);
  const fabColor = effectiveListId === 'inbox' ? INBOX_COLOR : (currentList?.color ?? INBOX_COLOR);
  const listIdForPage = effectiveListId === 'inbox' ? null : effectiveListId;
  const defaultListIdForForm = effectiveListId === 'inbox' ? null : effectiveListId;

  const handleSelectList = (id: 'inbox' | string) => {
    setSelectedListId(id);
    setSwitcherSheetVisible(false);
  };

  const handleOpenNewList = () => {
    setSwitcherSheetVisible(false);
    setNewListModalVisible(true);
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
    if (result.id) {
      setSelectedListId(result.id);
    }
  };

  if (!hydrated) {
    return (
      <ScreenLayout title="To Do's" scroll={false}>
        <View style={styles.loaderWrap}>
          <ActivityIndicator size="large" color={INBOX_COLOR} />
        </View>
      </ScreenLayout>
    );
  }

  return (
    <ScreenLayout title="To Do's" scroll={false}>
      <View style={styles.switcherRowWrap}>
        <Pressable
          style={styles.switcherRow}
          onPress={() => setSwitcherSheetVisible(true)}
          accessibilityRole="button"
          accessibilityLabel={`Current list: ${displayTitle}. Tap to switch list.`}>
          <View style={[styles.switcherDot, { backgroundColor: fabColor }]} />
          <ThemedText style={styles.switcherTitle} numberOfLines={1}>
            {displayTitle}
          </ThemedText>
          <MaterialIcons name="arrow-drop-down" size={24} color="#9BA1A6" />
        </Pressable>
      </View>

      <View style={styles.taskPageWrap}>
        <InboxStyleTaskPage
          title={displayTitle}
          fabColor={fabColor}
          listId={listIdForPage}
          defaultListId={defaultListIdForForm}
        />
      </View>

      <BottomSheetModal
        visible={switcherSheetVisible}
        onClose={() => setSwitcherSheetVisible(false)}>
        <View style={styles.sheetContent}>
          <ThemedText style={styles.sheetTitle}>Switch list</ThemedText>
          <Pressable
            style={styles.sheetRow}
            onPress={() => handleSelectList('inbox')}
            accessibilityRole="button"
            accessibilityLabel="Inbox">
            <View style={[styles.sheetDot, { backgroundColor: INBOX_COLOR }]} />
            <ThemedText style={styles.sheetRowText}>Inbox</ThemedText>
            {effectiveListId === 'inbox' ? (
              <MaterialIcons name="check" size={24} color={INBOX_COLOR} />
            ) : null}
          </Pressable>
          {lists.map((list) => (
            <Pressable
              key={list.id}
              style={styles.sheetRow}
              onPress={() => handleSelectList(list.id)}
              accessibilityRole="button"
              accessibilityLabel={list.name}>
              <View style={[styles.sheetDot, { backgroundColor: list.color }]} />
              <ThemedText style={styles.sheetRowText} numberOfLines={1}>
                {list.name}
              </ThemedText>
              {effectiveListId === list.id ? (
                <MaterialIcons name="check" size={24} color={list.color} />
              ) : null}
            </Pressable>
          ))}
          <Pressable
            style={styles.sheetNewRow}
            onPress={handleOpenNewList}
            accessibilityRole="button"
            accessibilityLabel="Create new list">
            <MaterialIcons name="add" size={24} color={INBOX_COLOR} />
            <ThemedText style={styles.sheetNewText}>New list</ThemedText>
          </Pressable>
        </View>
      </BottomSheetModal>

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
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  loaderWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  switcherRowWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  switcherRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1f2937',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 10,
  },
  switcherDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  switcherTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#ECEDEE',
  },
  taskPageWrap: {
    flex: 1,
    minHeight: 0,
  },
  sheetContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ECEDEE',
    marginBottom: 12,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 4,
    gap: 12,
  },
  sheetDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  sheetRowText: {
    flex: 1,
    fontSize: 16,
    color: '#ECEDEE',
  },
  sheetNewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  sheetNewText: {
    fontSize: 15,
    color: '#a78bfa',
    fontWeight: '500',
  },
  modalHeaderMinimal: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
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
});
