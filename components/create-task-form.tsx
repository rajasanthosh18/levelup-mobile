import { DatePickerModal } from '@/components/date-picker-modal';
import { LabelPicker } from '@/components/label-picker';
import { ListPicker } from '@/components/list-picker';
import { ThemedText } from '@/components/themed-text';
import { useLabels } from '@/hooks/use-labels';
import { useLists } from '@/hooks/use-lists';
import { useCreateUserPenalty, useUserPenalties } from '@/hooks/use-user-penalties';
import type { TaskPriority } from '@/types/supabase';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useEffect, useRef, useState } from 'react';
import { twMerge } from 'tailwind-merge';

const CHECKMARK_BLUE = '#38bdf8';

function formatDueDateLabel(d: Date): string {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dNorm = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  if (dNorm.getTime() === today.getTime()) return 'Today';
  if (dNorm.getTime() === tomorrow.getTime()) return 'Tomorrow';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[d.getMonth()]} ${d.getDate()}`;
}

const PRIORITY_ORDER: TaskPriority[] = ['none', 'low', 'medium', 'high'];

function getPriorityFlagColor(p: TaskPriority): string {
  switch (p) {
    case 'high':
      return '#f97316';
    case 'medium':
      return '#fb923c';
    case 'low':
      return '#fdba74';
    default:
      return '#9BA1A6';
  }
}

function getPenaltyLabel(
  penaltyId: string | null,
  userPenalties: { id: string; name: string }[]
): string {
  if (!penaltyId) return 'No penalty';
  const up = userPenalties.find((p) => p.id === penaltyId);
  return up?.name ?? 'No penalty';
}

export type CreateTaskFormProps = {
  onCreate: (input: {
    title: string;
    description?: string | null;
    due_date?: string | null;
    priority?: string | null;
    penalty_type?: string | null;
    penalty_id?: string | null;
    list_id?: string | null;
    label_ids?: string[];
  }) => Promise<{ error: string | null; taskId?: string }>;
  onSuccess?: (taskId?: string) => void;
  /** When true, show error text in the form (e.g. in modal). */
  showError?: boolean;
  /** When true, focus the title input on mount so keyboard opens (e.g. in modal). */
  autoFocus?: boolean;
  /** When true, show compact layout (input + accessory bar + penalty dropdown). */
  compact?: boolean;
  /** When true, parent (e.g. modal) handles keyboard; form renders without KeyboardAvoidingView. */
  keyboardManagedByParent?: boolean;
  /** Required for penalty dropdown (user penalties + create custom). */
  userId?: string | undefined;
  /** Pre-select this list when form is used from a specific context (e.g. Todos tab). */
  defaultListId?: string | null;
};

export function CreateTaskForm({
  onCreate,
  onSuccess,
  showError = true,
  autoFocus = false,
  compact = false,
  keyboardManagedByParent = false,
  userId,
  defaultListId,
}: CreateTaskFormProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState<Date | null>(null);
  const [priority, setPriority] = useState<TaskPriority>('none');
  const [penaltyId, setPenaltyId] = useState<string | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [showDescription, setShowDescription] = useState(false);
  const [isPenaltyDropdownOpen, setIsPenaltyDropdownOpen] = useState(false);
  const [isAddingCustom, setIsAddingCustom] = useState(false);
  const [customPenaltyName, setCustomPenaltyName] = useState('');
  const [listId, setListId] = useState<string | null>(defaultListId ?? null);
  const [labelIds, setLabelIds] = useState<string[]>([]);
  const [isListPickerOpen, setIsListPickerOpen] = useState(false);
  const [isLabelPickerOpen, setIsLabelPickerOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const { userPenalties } = useUserPenalties(userId);
  const { createUserPenalty, isCreating: isCreatingPenalty } = useCreateUserPenalty(userId);
  const { lists, createList } = useLists(userId);
  const { labels, createLabel } = useLabels(userId);

  useEffect(() => {
    if (autoFocus && inputRef.current) {
      const t = setTimeout(() => inputRef.current?.focus(), 300);
      return () => clearTimeout(t);
    }
  }, [autoFocus]);

  useEffect(() => {
    setListId(defaultListId ?? null);
  }, [defaultListId]);

  const handleSubmit = async () => {
    const t = title.trim();
    if (!t) return;
    setSubmitting(true);
    setError(null);
    const result = await onCreate({
      title: t,
      description: description.trim() || undefined,
      due_date: dueDate ? dueDate.toISOString() : null,
      priority: priority === 'none' ? null : priority,
      penalty_type: penaltyId ? 'custom' : null,
      penalty_id: penaltyId ?? null,
      list_id: listId ?? null,
      label_ids: labelIds.length > 0 ? labelIds : undefined,
    });
    setSubmitting(false);
    if (result.error) {
      setError(result.error);
    } else {
      setTitle('');
      setDescription('');
      setDueDate(null);
      setPriority('none');
      setPenaltyId(null);
      setListId(null);
      setLabelIds([]);
      onSuccess?.(result.taskId);
    }
  };

  const handleSelectUserPenalty = (id: string) => {
    setPenaltyId(id);
    setIsPenaltyDropdownOpen(false);
  };

  const handleAddCustomPenalty = async () => {
    const name = customPenaltyName.trim();
    if (!name) return;
    const result = await createUserPenalty(name);
    if (result.error) {
      setError(result.error);
      return;
    }
    if (result.id) {
      setPenaltyId(result.id);
      setCustomPenaltyName('');
      setIsAddingCustom(false);
      setIsPenaltyDropdownOpen(false);
    }
  };

  const canSubmit = !!title.trim() && !submitting;

  const containerClassName = twMerge(
    'px-4 pt-2 pb-6 border-t border-white/5 bg-[#151718]',
    compact && 'pt-3 pb-2.5'
  );
  const Wrapper = keyboardManagedByParent ? View : KeyboardAvoidingView;
  const wrapperProps = keyboardManagedByParent
    ? { className: containerClassName }
    : {
        className: containerClassName,
        behavior: (Platform.OS === 'ios' ? 'padding' : 'height') as 'padding' | 'height',
        keyboardVerticalOffset: 0,
      };

  const handleDateConfirm = (date: Date | null, time?: Date | null) => {
    if (!date) {
      setDueDate(null);
      setShowPicker(false);
      return;
    }
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    if (time) {
      d.setHours(time.getHours(), time.getMinutes(), 0, 0);
    }
    setDueDate(d);
    setShowPicker(false);
  };

  return (
    <Wrapper {...wrapperProps}>
      {!compact && showDescription ? (
        <View className="mb-2.5">
          <TextInput
            className="bg-[#1f2937] rounded-[10px] px-3.5 py-2.5 text-[15px] text-[#ECEDEE] min-h-[64px] border border-[#374151]"
            placeholder="Add description (optional)"
            placeholderTextColor="#94a3b8"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={2}
            editable={!submitting}
            style={{ textAlignVertical: 'top' }}
          />
        </View>
      ) : null}

      <View className="flex-row items-center">
        <TextInput
          ref={inputRef}
          className={twMerge(
            'flex-1 bg-[#1f2937] rounded-xl px-4 py-3.5 text-base text-[#ECEDEE] border border-[#374151]',
            compact && 'bg-transparent border-0 rounded-none px-0'
          )}
          placeholder="What would you like to do?"
          placeholderTextColor="#94a3b8"
          value={title}
          onChangeText={setTitle}
          editable={!submitting}
          returnKeyType="done"
          onSubmitEditing={canSubmit ? handleSubmit : undefined}
        />
      </View>

      <Pressable
        className="flex-row items-center justify-between py-2.5 px-1 mb-2"
        onPress={() => setIsPenaltyDropdownOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: isPenaltyDropdownOpen }}
        accessibilityLabel={`If I miss: ${getPenaltyLabel(penaltyId, userPenalties)}`}>
        <ThemedText style={{ fontSize: 14, color: '#9BA1A6' }}>
          If I miss: {getPenaltyLabel(penaltyId, userPenalties)}
        </ThemedText>
        <MaterialIcons
          name={isPenaltyDropdownOpen ? 'expand-less' : 'expand-more'}
          size={24}
          color="#9BA1A6"
        />
      </Pressable>

      {isPenaltyDropdownOpen ? (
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
              Your penalties
            </ThemedText>
            {userPenalties.length === 0 && !isAddingCustom ? (
              <ThemedText
                style={{
                  fontSize: 14,
                  color: '#9BA1A6',
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                }}>
                No penalties yet. Add one below.
              </ThemedText>
            ) : null}
            {userPenalties.map((up) => (
              <Pressable
                key={up.id}
                className={twMerge(
                  'flex-row items-center py-2.5 px-3 gap-2',
                  penaltyId === up.id && 'bg-sky-400/15 rounded-lg'
                )}
                onPress={() => handleSelectUserPenalty(up.id)}>
                <ThemedText
                  style={{
                    fontSize: 15,
                    color: penaltyId === up.id ? CHECKMARK_BLUE : '#ECEDEE',
                  }}>
                  {up.name}
                </ThemedText>
              </Pressable>
            ))}
            {isAddingCustom ? (
              <View className="flex-row items-center gap-2 py-2 px-2 mt-1">
                <TextInput
                  className="flex-1 bg-[#151718] rounded-lg px-3 py-2 text-[15px] text-[#ECEDEE] border border-[#374151]"
                  placeholder="e.g. 20 jumping jacks"
                  placeholderTextColor="#94a3b8"
                  value={customPenaltyName}
                  onChangeText={setCustomPenaltyName}
                  editable={!isCreatingPenalty}
                  autoFocus
                />
                <Pressable
                  className="py-2 px-3"
                  onPress={handleAddCustomPenalty}
                  disabled={!customPenaltyName.trim() || isCreatingPenalty}>
                  <ThemedText style={{ fontSize: 15, color: CHECKMARK_BLUE, fontWeight: '600' }}>
                    Add
                  </ThemedText>
                </Pressable>
                <Pressable
                  className="py-2 px-2"
                  onPress={() => {
                    setIsAddingCustom(false);
                    setCustomPenaltyName('');
                  }}>
                  <ThemedText style={{ fontSize: 15, color: '#9BA1A6' }}>Cancel</ThemedText>
                </Pressable>
              </View>
            ) : (
              <Pressable
                className="flex-row items-center py-2.5 px-3 gap-2"
                onPress={() => setIsAddingCustom(true)}>
                <MaterialIcons name="add" size={20} color={CHECKMARK_BLUE} />
                <ThemedText style={{ fontSize: 15, color: CHECKMARK_BLUE }}>
                  Add custom penalty
                </ThemedText>
              </Pressable>
            )}
          </ScrollView>
        </View>
      ) : null}

      <ListPicker
        open={isListPickerOpen}
        onClose={() => setIsListPickerOpen(false)}
        lists={lists}
        selectedListId={listId}
        onSelect={(id) => setListId(id)}
        userId={userId}
        onCreateList={async (input) => {
          const res = await createList(input);
          return res;
        }}
      />

      <LabelPicker
        open={isLabelPickerOpen}
        onClose={() => setIsLabelPickerOpen(false)}
        labels={labels}
        selectedLabelIds={labelIds}
        onSelect={setLabelIds}
        userId={userId}
        onCreateLabel={async (input) => {
          const res = await createLabel(input);
          return res;
        }}
      />

      <View
        className={twMerge(
          'flex-row items-center gap-1 mb-2.5',
          compact && 'mb-2'
        )}>
        <Pressable
          className="flex-row items-center py-2 px-2.5 gap-1"
          onPress={() => setShowPicker(true)}>
          <MaterialIcons name="event" size={20} color="#f97316" />
          <ThemedText style={{ fontSize: 14, color: '#f97316' }}>
          {dueDate ? formatDueDateLabel(dueDate) : 'No due date'}
          </ThemedText>
        </Pressable>
        <Pressable
          className="flex-row items-center py-2 px-2.5 gap-1"
          onPress={() => setPriority(PRIORITY_ORDER[(PRIORITY_ORDER.indexOf(priority) + 1) % 4])}>
          <MaterialIcons name="flag" size={20} color={getPriorityFlagColor(priority)} />
        </Pressable>
        <Pressable
          className="flex-row items-center py-2 px-2.5 gap-1"
          onPress={() => {
            setIsListPickerOpen((v) => !v);
            if (isLabelPickerOpen) setIsLabelPickerOpen(false);
          }}>
          <MaterialIcons
            name="format-list-bulleted"
            size={20}
            color={listId !== null ? lists.find((l) => l.id === listId)?.color ?? '#9BA1A6' : '#9BA1A6'}
          />
          <ThemedText style={{ fontSize: 14, color: '#9BA1A6' }} numberOfLines={1}>
            {listId === null
              ? 'Inbox'
              : lists.find((l) => l.id === listId)?.name ?? 'List'}
          </ThemedText>
        </Pressable>
        <Pressable
          className="flex-row items-center py-2 px-2.5 gap-1"
          onPress={() => {
            setIsLabelPickerOpen((v) => !v);
            if (isListPickerOpen) setIsListPickerOpen(false);
          }}>
          <MaterialIcons
            name="label"
            size={20}
            color={labelIds.length > 0 ? CHECKMARK_BLUE : '#9BA1A6'}
          />
          {labelIds.length > 0 ? (
            <ThemedText style={{ fontSize: 14, color: CHECKMARK_BLUE }}>{labelIds.length}</ThemedText>
          ) : null}
        </Pressable>
        <Pressable
          className="flex-row items-center py-2 px-2.5 gap-1"
          onPress={() => setShowDescription((v) => !v)}>
          <MaterialIcons
            name="more-horiz"
            size={20}
            color={showDescription ? CHECKMARK_BLUE : '#9BA1A6'}
          />
        </Pressable>
        <Pressable className="flex-row items-center py-2 px-2.5 gap-1">
          <MaterialIcons name="mic" size={20} color="#9BA1A6" />
        </Pressable>
      </View>

      <DatePickerModal
        visible={showPicker}
        initialDate={dueDate}
        onConfirm={handleDateConfirm}
        onClose={() => setShowPicker(false)}
      />

      {showError && error ? (
        <ThemedText style={{ fontSize: 14, color: '#f87171', marginBottom: 8 }}>{error}</ThemedText>
      ) : null}
    </Wrapper>
  );
}
