import { ThemedText } from '@/components/themed-text';
import type { HabitFrequencyType } from '@/types/supabase';
import type { Json } from '@/types/supabase';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { twMerge } from 'tailwind-merge';

const HABIT_COLORS = [
  '#a78bfa',
  '#38bdf8',
  '#22c55e',
  '#f59e0b',
  '#f87171',
  '#ec4899',
  '#8b5cf6',
  '#06b6d4',
];

const HABIT_ICONS = [
  'repeat',
  'local-drink',
  'fitness-center',
  'self-improvement',
  'menu-book',
  'bedtime',
  'wb-sunny',
  'star',
] as const;

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export interface CreateHabitFormProps {
  onSubmit: (input: {
    title: string;
    description?: string | null;
    frequency_type: HabitFrequencyType;
    frequency_value: Json | null;
    color: string | null;
    icon: string | null;
  }) => Promise<{ error: string | null; habitId?: string }>;
  onSuccess?: (habitId?: string) => void;
  showError?: boolean;
  autoFocus?: boolean;
  keyboardManagedByParent?: boolean;
  /** When provided, form is in edit mode with these initial values */
  initialValues?: {
    title: string;
    description?: string | null;
    frequency_type: HabitFrequencyType;
    frequency_value: Json | null;
    color: string | null;
    icon: string | null;
  };
}

export function CreateHabitForm({
  onSubmit,
  onSuccess,
  showError = true,
  autoFocus = false,
  keyboardManagedByParent = false,
  initialValues,
}: CreateHabitFormProps) {
  const [title, setTitle] = useState(initialValues?.title ?? '');
  const [description, setDescription] = useState(initialValues?.description ?? '');
  const [frequencyType, setFrequencyType] = useState<HabitFrequencyType>(
    (initialValues?.frequency_type as HabitFrequencyType) ?? 'daily'
  );
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>(
    (initialValues?.frequency_value as { days?: number[] })?.days ?? []
  );
  const [timesPerWeek, setTimesPerWeek] = useState(
    (initialValues?.frequency_value as { times?: number })?.times ?? 3
  );
  const [color, setColor] = useState(initialValues?.color ?? HABIT_COLORS[0]);
  const [icon, setIcon] = useState(initialValues?.icon ?? HABIT_ICONS[0]);
  const [showDescription, setShowDescription] = useState(!!initialValues?.description);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    if (initialValues) {
      setTitle(initialValues.title);
      setDescription(initialValues.description ?? '');
      setFrequencyType(initialValues.frequency_type as HabitFrequencyType);
      const fv = initialValues.frequency_value as { days?: number[]; times?: number } | null;
      setDaysOfWeek(fv?.days ?? []);
      setTimesPerWeek(fv?.times ?? 3);
      setColor(initialValues.color ?? HABIT_COLORS[0]);
      setIcon(initialValues.icon ?? HABIT_ICONS[0]);
      setShowDescription(!!initialValues.description);
    }
  }, [initialValues]);

  useEffect(() => {
    if (autoFocus && inputRef.current) {
      const t = setTimeout(() => inputRef.current?.focus(), 300);
      return () => clearTimeout(t);
    }
  }, [autoFocus]);

  const getFrequencyValue = (): Json | null => {
    if (frequencyType === 'daily') return null;
    if (frequencyType === 'days_of_week') return { days: daysOfWeek };
    return { times: timesPerWeek };
  };

  const handleSubmit = async () => {
    const t = title.trim();
    if (!t) return;
    setSubmitting(true);
    setError(null);
    const result = await onSubmit({
      title: t,
      description: description.trim() || null,
      frequency_type: frequencyType,
      frequency_value: getFrequencyValue(),
      color,
      icon,
    });
    setSubmitting(false);
    if (result.error) {
      setError(result.error);
    } else {
      if (!initialValues) {
        setTitle('');
        setDescription('');
        setFrequencyType('daily');
        setDaysOfWeek([]);
        setTimesPerWeek(3);
        setColor(HABIT_COLORS[0]);
        setIcon(HABIT_ICONS[0]);
      }
      onSuccess?.(result.habitId);
    }
  };

  const toggleDay = (day: number) => {
    setDaysOfWeek((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b)
    );
  };

  const canSubmit = !!title.trim() && !submitting;

  const containerClassName = twMerge(
    'px-4 pt-2 pb-6 border-t border-white/5 bg-[#151718]',
    'pt-3 pb-2.5'
  );
  const Wrapper = keyboardManagedByParent ? View : KeyboardAvoidingView;
  const wrapperProps = keyboardManagedByParent
    ? { className: containerClassName }
    : {
        className: containerClassName,
        behavior: (Platform.OS === 'ios' ? 'padding' : 'height') as 'padding' | 'height',
        keyboardVerticalOffset: 0,
      };

  return (
    <Wrapper {...wrapperProps}>
      {showDescription ? (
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

      <View className="flex-row items-center mb-3">
        <TextInput
          ref={inputRef}
          className="flex-1 bg-[#1f2937] rounded-xl px-4 py-3.5 text-base text-[#ECEDEE] border border-[#374151]"
          placeholder="Habit name"
          placeholderTextColor="#94a3b8"
          value={title}
          onChangeText={setTitle}
          editable={!submitting}
          returnKeyType="done"
          onSubmitEditing={canSubmit ? handleSubmit : undefined}
        />
      </View>

      <ThemedText style={{ fontSize: 12, fontWeight: '600', color: '#9BA1A6', marginBottom: 8 }}>
        Repeat
      </ThemedText>
      <View className="flex-row flex-wrap gap-2 mb-4">
        <Pressable
          onPress={() => setFrequencyType('daily')}
          className="px-3 py-2 rounded-lg"
          style={{
            backgroundColor: frequencyType === 'daily' ? '#a78bfa' : '#1f2937',
          }}>
          <ThemedText
            style={{
              fontSize: 14,
              color: frequencyType === 'daily' ? '#fff' : '#ECEDEE',
              fontWeight: '500',
            }}>
            Daily
          </ThemedText>
        </Pressable>
        <Pressable
          onPress={() => setFrequencyType('days_of_week')}
          className="px-3 py-2 rounded-lg"
          style={{
            backgroundColor: frequencyType === 'days_of_week' ? '#a78bfa' : '#1f2937',
          }}>
          <ThemedText
            style={{
              fontSize: 14,
              color: frequencyType === 'days_of_week' ? '#fff' : '#ECEDEE',
              fontWeight: '500',
            }}>
            Specific days
          </ThemedText>
        </Pressable>
        <Pressable
          onPress={() => setFrequencyType('times_per_week')}
          className="px-3 py-2 rounded-lg"
          style={{
            backgroundColor: frequencyType === 'times_per_week' ? '#a78bfa' : '#1f2937',
          }}>
          <ThemedText
            style={{
              fontSize: 14,
              color: frequencyType === 'times_per_week' ? '#fff' : '#ECEDEE',
              fontWeight: '500',
            }}>
            X per week
          </ThemedText>
        </Pressable>
      </View>

      {frequencyType === 'days_of_week' && (
        <View className="flex-row flex-wrap gap-2 mb-4">
          {[0, 1, 2, 3, 4, 5, 6].map((day) => (
            <Pressable
              key={day}
              onPress={() => toggleDay(day)}
              className="w-10 h-10 rounded-full items-center justify-center"
              style={{
                backgroundColor: daysOfWeek.includes(day) ? '#a78bfa' : '#1f2937',
              }}>
              <ThemedText
                style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: daysOfWeek.includes(day) ? '#fff' : '#9BA1A6',
                }}>
                {DAY_LABELS[day][0]}
              </ThemedText>
            </Pressable>
          ))}
        </View>
      )}

      {frequencyType === 'times_per_week' && (
        <View className="flex-row items-center gap-3 mb-4">
          <Pressable
            onPress={() => setTimesPerWeek((n) => Math.max(1, n - 1))}
            className="w-10 h-10 rounded-full bg-[#1f2937] items-center justify-center">
            <MaterialIcons name="remove" size={24} color="#ECEDEE" />
          </Pressable>
          <ThemedText style={{ fontSize: 18, fontWeight: '600', color: '#ECEDEE', minWidth: 24, textAlign: 'center' }}>
            {timesPerWeek}
          </ThemedText>
          <Pressable
            onPress={() => setTimesPerWeek((n) => Math.min(7, n + 1))}
            className="w-10 h-10 rounded-full bg-[#1f2937] items-center justify-center">
            <MaterialIcons name="add" size={24} color="#ECEDEE" />
          </Pressable>
          <ThemedText style={{ fontSize: 14, color: '#9BA1A6' }}>times per week</ThemedText>
        </View>
      )}

      <ThemedText style={{ fontSize: 12, fontWeight: '600', color: '#9BA1A6', marginBottom: 8 }}>
        Color
      </ThemedText>
      <View className="flex-row flex-wrap gap-3 mb-4">
        {HABIT_COLORS.map((c) => (
          <Pressable
            key={c}
            onPress={() => setColor(c)}
            className="w-8 h-8 rounded-full border-2"
            style={{
              backgroundColor: c,
              borderColor: color === c ? '#fff' : 'transparent',
            }}
          />
        ))}
      </View>

      <ThemedText style={{ fontSize: 12, fontWeight: '600', color: '#9BA1A6', marginBottom: 8 }}>
        Icon
      </ThemedText>
      <View className="flex-row flex-wrap gap-3 mb-4">
        {HABIT_ICONS.map((name) => (
          <Pressable
            key={name}
            onPress={() => setIcon(name)}
            className="w-10 h-10 rounded-full items-center justify-center"
            style={{
              backgroundColor: icon === name ? '#a78bfa' : '#1f2937',
            }}>
            <MaterialIcons
              name={name}
              size={22}
              color={icon === name ? '#fff' : '#9BA1A6'}
            />
          </Pressable>
        ))}
      </View>

      <Pressable
        onPress={() => setShowDescription((v) => !v)}
        className="flex-row items-center py-2 mb-3">
        <MaterialIcons
          name="more-horiz"
          size={20}
          color={showDescription ? '#38bdf8' : '#9BA1A6'}
        />
        <ThemedText style={{ fontSize: 14, color: '#9BA1A6', marginLeft: 8 }}>
          {showDescription ? 'Hide description' : 'Add description'}
        </ThemedText>
      </Pressable>

      {showError && error ? (
        <ThemedText style={{ fontSize: 14, color: '#f87171', marginBottom: 8 }}>{error}</ThemedText>
      ) : null}

      <Pressable
        onPress={handleSubmit}
        disabled={!canSubmit}
        className="py-3.5 rounded-xl items-center"
        style={{
          backgroundColor: canSubmit ? '#a78bfa' : '#374151',
          opacity: canSubmit ? 1 : 0.6,
        }}>
        <ThemedText style={{ fontSize: 16, fontWeight: '600', color: '#fff' }}>
          {initialValues ? 'Save' : 'Create habit'}
        </ThemedText>
      </Pressable>
    </Wrapper>
  );
}
