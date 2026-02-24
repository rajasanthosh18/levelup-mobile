import { DatePickerModal } from '@/components/date-picker-modal';
import { ThemedText } from '@/components/themed-text';
import type { TaskPriority } from '@/types/supabase';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useEffect, useRef, useState } from 'react';

const CHECKMARK_BLUE = '#38bdf8';
const INPUT_BG = '#1f2937';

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

export type CreateTaskFormProps = {
  onCreate: (input: {
    title: string;
    description?: string | null;
    due_date?: string | null;
    priority?: string | null;
  }) => Promise<{ error: string | null }>;
  onSuccess?: () => void;
  /** When true, show error text in the form (e.g. in modal). */
  showError?: boolean;
  /** When true, focus the title input on mount so keyboard opens (e.g. in modal). */
  autoFocus?: boolean;
  /** When true, show only the input row + checkmark (no accessory bar, no description). */
  compact?: boolean;
  /** When true, parent (e.g. modal) handles keyboard; form renders without KeyboardAvoidingView. */
  keyboardManagedByParent?: boolean;
};

export function CreateTaskForm({
  onCreate,
  onSuccess,
  showError = true,
  autoFocus = false,
  compact = false,
  keyboardManagedByParent = false,
}: CreateTaskFormProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState<Date | null>(null);
  const [priority, setPriority] = useState<TaskPriority>('none');
  const [showPicker, setShowPicker] = useState(false);
  const [showDescription, setShowDescription] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    if (autoFocus && inputRef.current) {
      const t = setTimeout(() => inputRef.current?.focus(), 300);
      return () => clearTimeout(t);
    }
  }, [autoFocus]);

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
    });
    setSubmitting(false);
    if (result.error) {
      setError(result.error);
    } else {
      setTitle('');
      setDescription('');
      setDueDate(null);
      setPriority('none');
      onSuccess?.();
    }
  };

  const canSubmit = !!title.trim() && !submitting;

  const containerStyle = [styles.container, compact && styles.containerCompact];
  const Wrapper = keyboardManagedByParent ? View : KeyboardAvoidingView;
  const wrapperProps = keyboardManagedByParent
    ? { style: containerStyle }
    : {
        style: containerStyle,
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
        <View style={styles.descriptionWrap}>
          <TextInput
            style={styles.descriptionInput}
            placeholder="Add description (optional)"
            placeholderTextColor="#94a3b8"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={2}
            editable={!submitting}
          />
        </View>
      ) : null}

      {!compact ? (
        <View style={styles.accessoryBar}>
          <Pressable
            style={styles.accessoryBtn}
            onPress={() => setShowPicker(true)}>
            <MaterialIcons name="event" size={20} color="#f97316" />
            <ThemedText style={styles.todayLabel}>
              {dueDate ? formatDueDateLabel(dueDate) : 'Today'}
            </ThemedText>
          </Pressable>
          <Pressable
            style={styles.accessoryBtn}
            onPress={() => setPriority(PRIORITY_ORDER[(PRIORITY_ORDER.indexOf(priority) + 1) % 4])}>
            <MaterialIcons name="flag" size={20} color={getPriorityFlagColor(priority)} />
          </Pressable>
          <Pressable style={styles.accessoryBtn}>
            <MaterialIcons name="label" size={20} color="#9BA1A6" />
          </Pressable>
          <Pressable
            style={styles.accessoryBtn}
            onPress={() => setShowDescription((v) => !v)}>
            <MaterialIcons
              name="more-horiz"
              size={20}
              color={showDescription ? CHECKMARK_BLUE : '#9BA1A6'}
            />
          </Pressable>
        </View>
      ) : null}

      <DatePickerModal
        visible={showPicker}
        initialDate={dueDate}
        onConfirm={handleDateConfirm}
        onClose={() => setShowPicker(false)}
      />

      {showError && error ? (
        <ThemedText style={styles.fieldError}>{error}</ThemedText>
      ) : null}

      {compact ? (
        <Pressable
          style={styles.compactDueRow}
          onPress={() => setShowPicker(true)}>
          <MaterialIcons name="event" size={20} color="#f97316" />
          <ThemedText style={styles.todayLabel}>
            Due: {dueDate ? formatDueDateLabel(dueDate) : 'Today'}
          </ThemedText>
        </Pressable>
      ) : null}

      <View style={[styles.inputRow, compact && styles.inputRowCompact]}>
        <TextInput
          ref={inputRef}
          style={[styles.input, compact && styles.inputCompact]}
          placeholder="What would you like to do?"
          placeholderTextColor="#94a3b8"
          value={title}
          onChangeText={setTitle}
          editable={!submitting}
          returnKeyType="done"
          onSubmitEditing={canSubmit ? handleSubmit : undefined}
        />
        {!compact ? (
          <Pressable
            style={[styles.checkmarkBtn, !canSubmit && styles.checkmarkDisabled]}
            onPress={handleSubmit}
            disabled={!canSubmit}>
            {submitting ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <MaterialIcons name="check" size={28} color="#fff" />
            )}
          </Pressable>
        ) : null}
      </View>
    </Wrapper>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
    backgroundColor: '#151718',
  },
  containerCompact: {
    paddingTop: 12,
    paddingBottom: 10,
  },
  descriptionWrap: {
    marginBottom: 10,
  },
  descriptionInput: {
    backgroundColor: INPUT_BG,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: '#ECEDEE',
    minHeight: 64,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderColor: '#374151',
  },
  accessoryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 10,
  },
  accessoryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    gap: 4,
  },
  todayLabel: {
    fontSize: 14,
    color: '#f97316',
  },
  compactDueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 0,
    marginBottom: 8,
  },
  fieldError: {
    fontSize: 14,
    color: '#f87171',
    marginBottom: 8,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  inputRowCompact: {
    gap: 0,
  },
  input: {
    flex: 1,
    backgroundColor: INPUT_BG,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#ECEDEE',
    borderWidth: 1,
    borderColor: '#374151',
  },
  inputCompact: {
    backgroundColor: 'transparent',
    borderWidth: 0,
    borderRadius: 0,
    paddingHorizontal: 0,
  },
  checkmarkBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: CHECKMARK_BLUE,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 4,
  },
  checkmarkDisabled: {
    opacity: 0.5,
  },
});
