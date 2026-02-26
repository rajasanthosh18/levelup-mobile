import { LabelChip } from '@/components/label-chip';
import { ThemedText } from '@/components/themed-text';
import type { Database } from '@/types/supabase';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { twMerge } from 'tailwind-merge';

type LabelRow = Database['public']['Tables']['labels']['Row'];

const CHECKMARK_BLUE = '#38bdf8';

const PRESET_COLORS = [
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#38bdf8',
  '#a78bfa',
];

export interface LabelPickerProps {
  open: boolean;
  onClose: () => void;
  labels: LabelRow[];
  selectedLabelIds: string[];
  onSelect: (labelIds: string[]) => void;
  userId: string | undefined;
  onCreateLabel?: (input: { name: string; color?: string }) => Promise<{ error: string | null; id?: string }>;
}

export function LabelPicker({
  open,
  onClose,
  labels,
  selectedLabelIds,
  onSelect,
  userId,
  onCreateLabel,
}: LabelPickerProps) {
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newLabelName, setNewLabelName] = useState('');
  const [newLabelColor, setNewLabelColor] = useState(PRESET_COLORS[0]);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleLabel = (labelId: string) => {
    if (selectedLabelIds.includes(labelId)) {
      onSelect(selectedLabelIds.filter((id) => id !== labelId));
    } else {
      onSelect([...selectedLabelIds, labelId]);
    }
  };

  const handleCreateLabel = async () => {
    const name = newLabelName.trim();
    if (!name || !onCreateLabel || !userId) return;
    setCreating(true);
    setError(null);
    const result = await onCreateLabel({ name, color: newLabelColor });
    setCreating(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    if (result.id) {
      setNewLabelName('');
      setNewLabelColor(PRESET_COLORS[0]);
      setIsAddingNew(false);
      onSelect([...selectedLabelIds, result.id]);
    }
  };

  if (!open) return null;

  return (
    <View className="max-h-[280px] mb-2 bg-[#1f2937] rounded-xl border border-[#374151] overflow-hidden">
      <ScrollView
        className="max-h-[280px] py-2 px-1"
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
          Labels
        </ThemedText>
        {labels.length === 0 && !isAddingNew ? (
          <ThemedText
            style={{
              fontSize: 14,
              color: '#9BA1A6',
              paddingHorizontal: 12,
              paddingVertical: 8,
            }}>
            No labels yet. Add one below.
          </ThemedText>
        ) : null}
        {labels.map((label) => {
          const isSelected = selectedLabelIds.includes(label.id);
          return (
            <Pressable
              key={label.id}
              className={twMerge(
                'flex-row items-center py-2.5 px-3 gap-2',
                isSelected && 'bg-sky-400/15 rounded-lg'
              )}
              onPress={() => toggleLabel(label.id)}>
              {isSelected ? (
                <MaterialIcons name="check-box" size={22} color={CHECKMARK_BLUE} />
              ) : (
                <MaterialIcons name="check-box-outline-blank" size={22} color="#9BA1A6" />
              )}
              <LabelChip name={label.name} color={label.color} size="sm" />
            </Pressable>
          );
        })}
        {isAddingNew ? (
          <View className="py-2 px-2 mt-1">
            <View className="flex-row items-center gap-2 mb-2">
              <TextInput
                className="flex-1 bg-[#151718] rounded-lg px-3 py-2 text-[15px] text-[#ECEDEE] border border-[#374151]"
                placeholder="Label name"
                placeholderTextColor="#94a3b8"
                value={newLabelName}
                onChangeText={(t) => {
                  setNewLabelName(t);
                  setError(null);
                }}
                editable={!creating}
                autoFocus
              />
              <Pressable
                className="py-2 px-3"
                onPress={handleCreateLabel}
                disabled={!newLabelName.trim() || creating}>
                <ThemedText style={{ fontSize: 15, color: CHECKMARK_BLUE, fontWeight: '600' }}>
                  Add
                </ThemedText>
              </Pressable>
              <Pressable
                className="py-2 px-2"
                onPress={() => {
                  setIsAddingNew(false);
                  setNewLabelName('');
                  setError(null);
                }}>
                <ThemedText style={{ fontSize: 15, color: '#9BA1A6' }}>Cancel</ThemedText>
              </Pressable>
            </View>
            <View className="flex-row flex-wrap gap-2 px-1">
              {PRESET_COLORS.map((color) => (
                <Pressable
                  key={color}
                  className={twMerge(
                    'w-8 h-8 rounded-full border-2',
                    newLabelColor === color ? 'border-white' : 'border-transparent'
                  )}
                  style={{ backgroundColor: color }}
                  onPress={() => setNewLabelColor(color)}
                />
              ))}
            </View>
          </View>
        ) : (
          onCreateLabel &&
          userId && (
            <Pressable
              className="flex-row items-center py-2.5 px-3 gap-2"
              onPress={() => setIsAddingNew(true)}>
              <MaterialIcons name="add" size={20} color={CHECKMARK_BLUE} />
              <ThemedText style={{ fontSize: 15, color: CHECKMARK_BLUE }}>
                New Label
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
