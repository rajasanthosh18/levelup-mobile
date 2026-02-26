import { ThemedText } from '@/components/themed-text';
import type { Database } from '@/types/supabase';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { twMerge } from 'tailwind-merge';

type ListRow = Database['public']['Tables']['lists']['Row'];

const CHECKMARK_BLUE = '#38bdf8';
const INBOX_ICON = 'inbox';

export interface ListPickerProps {
  open: boolean;
  onClose: () => void;
  lists: ListRow[];
  selectedListId: string | null;
  onSelect: (listId: string | null) => void;
  userId: string | undefined;
  onCreateList?: (input: { name: string; color?: string; icon?: string }) => Promise<{ error: string | null; id?: string }>;
}

export function ListPicker({
  open,
  onClose,
  lists,
  selectedListId,
  onSelect,
  userId,
  onCreateList,
}: ListPickerProps) {
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSelect = (listId: string | null) => {
    onSelect(listId);
    onClose();
  };

  const handleCreateList = async () => {
    const name = newListName.trim();
    if (!name || !onCreateList || !userId) return;
    setCreating(true);
    setError(null);
    const result = await onCreateList({ name });
    setCreating(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    if (result.id) {
      setNewListName('');
      setIsAddingNew(false);
      onSelect(result.id);
      onClose();
    }
  };

  if (!open) return null;

  return (
    <View className="max-h-[220px] mb-2 bg-[#1f2937] rounded-xl border border-[#374151] overflow-hidden">
      <ScrollView
        className="max-h-[220px] py-2 px-1"
        nestedScrollEnabled
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <ThemedText
          style={{
            fontSize: 12,
            fontWeight: '700',
            color: '#9BA1A6',
            letterSpacing: 0.5,
            marginBottom: 6,
            paddingHorizontal: 12,
          }}>
          List
        </ThemedText>
        <Pressable
          className={twMerge(
            'flex-row items-center py-2.5 px-3 gap-2',
            selectedListId === null && 'bg-sky-400/15 rounded-lg'
          )}
          onPress={() => handleSelect(null)}>
          <MaterialIcons
            name={INBOX_ICON as keyof typeof MaterialIcons.glyphMap}
            size={20}
            color={selectedListId === null ? CHECKMARK_BLUE : '#9BA1A6'}
          />
          <ThemedText
            style={{
              fontSize: 15,
              color: selectedListId === null ? CHECKMARK_BLUE : '#ECEDEE',
            }}>
            Inbox
          </ThemedText>
        </Pressable>
        {lists.map((list) => (
          <Pressable
            key={list.id}
            className={twMerge(
              'flex-row items-center py-2.5 px-3 gap-2',
              selectedListId === list.id && 'bg-sky-400/15 rounded-lg'
            )}
            onPress={() => handleSelect(list.id)}>
            <View
              className="w-4 h-4 rounded-full"
              style={{ backgroundColor: list.color }}
            />
            <ThemedText
              style={{
                fontSize: 15,
                color: selectedListId === list.id ? CHECKMARK_BLUE : '#ECEDEE',
              }}>
              {list.name}
            </ThemedText>
          </Pressable>
        ))}
        {isAddingNew ? (
          <View className="flex-row items-center gap-2 py-2 px-2 mt-1">
            <TextInput
              className="flex-1 bg-[#151718] rounded-lg px-3 py-2 text-[15px] text-[#ECEDEE] border border-[#374151]"
              placeholder="List name"
              placeholderTextColor="#94a3b8"
              value={newListName}
              onChangeText={(t) => {
                setNewListName(t);
                setError(null);
              }}
              editable={!creating}
              autoFocus
            />
            <Pressable
              className="py-2 px-3"
              onPress={handleCreateList}
              disabled={!newListName.trim() || creating}>
              <ThemedText style={{ fontSize: 15, color: CHECKMARK_BLUE, fontWeight: '600' }}>
                Add
              </ThemedText>
            </Pressable>
            <Pressable
              className="py-2 px-2"
              onPress={() => {
                setIsAddingNew(false);
                setNewListName('');
                setError(null);
              }}>
              <ThemedText style={{ fontSize: 15, color: '#9BA1A6' }}>Cancel</ThemedText>
            </Pressable>
          </View>
        ) : (
          onCreateList &&
          userId && (
            <Pressable
              className="flex-row items-center py-2.5 px-3 gap-2"
              onPress={() => setIsAddingNew(true)}>
              <MaterialIcons name="add" size={20} color={CHECKMARK_BLUE} />
              <ThemedText style={{ fontSize: 15, color: CHECKMARK_BLUE }}>
                New List
              </ThemedText>
            </Pressable>
          )
        )}
        {error ? (
          <ThemedText style={{ fontSize: 13, color: '#f87171', paddingHorizontal: 12, paddingTop: 4 }}>
            {error}
          </ThemedText>
        ) : null}
      </ScrollView>
    </View>
  );
}
