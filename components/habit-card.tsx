import { ThemedText } from '@/components/themed-text';
import type { Database } from '@/types/supabase';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, View } from 'react-native';
type HabitRow = Database['public']['Tables']['habits']['Row'];
type HabitCompletionRow = Database['public']['Tables']['habit_completions']['Row'];

const VALID_ICONS = [
  'repeat',
  'local-drink',
  'fitness-center',
  'self-improvement',
  'menu-book',
  'bedtime',
  'wb-sunny',
  'star',
] as const;

function getLast7Days(): string[] {
  const out: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

export function HabitWeekBar({
  habitId,
  completions,
}: {
  habitId: string;
  completions: HabitCompletionRow[];
}) {
  const dates = getLast7Days();
  const completedSet = new Set(
    completions
      .filter((c) => c.habit_id === habitId)
      .map((c) => c.completed_date)
  );
  return (
    <View className="flex-row items-center gap-1 mt-1.5">
      {dates.map((date) => {
        const done = completedSet.has(date);
        return (
          <View
            key={date}
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: done ? '#22c55e' : 'rgba(255,255,255,0.15)' }}
          />
        );
      })}
    </View>
  );
}

export interface HabitCardProps {
  habit: HabitRow;
  completions: HabitCompletionRow[];
  currentStreak: number;
  onToggleToday: (habitId: string) => void;
  isTodayCompleted: boolean;
  isToggling?: boolean;
}

export function HabitCard({
  habit,
  completions,
  currentStreak,
  onToggleToday,
  isTodayCompleted,
  isToggling = false,
}: HabitCardProps) {
  const router = useRouter();
  const color = habit.color ?? '#a78bfa';
  const iconName = (VALID_ICONS.includes(habit.icon as (typeof VALID_ICONS)[number])
    ? habit.icon
    : 'repeat') as (typeof VALID_ICONS)[number];

  const handleCheckPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onToggleToday(habit.id);
  };

  const handleCardPress = () => {
    router.push({ pathname: '/habit/[id]' as const, params: { id: habit.id } });
  };

  return (
    <Pressable
      onPress={handleCardPress}
      className="flex-row items-center rounded-xl overflow-hidden mb-3"
      style={{ backgroundColor: '#1f2937' }}
      accessibilityRole="button"
      accessibilityLabel={`${habit.title}, streak ${currentStreak}`}>
      <View style={{ width: 4, alignSelf: 'stretch', backgroundColor: color }} />
      <View className="flex-1 flex-row items-center py-3 px-3 gap-3">
        <MaterialIcons name={iconName} size={22} color={color} />
        <View className="flex-1 min-w-0">
          <ThemedText className="text-[15px] font-semibold text-[#ECEDEE]" numberOfLines={1}>
            {habit.title}
          </ThemedText>
          <View className="flex-row items-center gap-2 mt-0.5">
            {currentStreak > 0 && (
              <ThemedText className="text-xs text-[#9BA1A6]">🔥 {currentStreak}</ThemedText>
            )}
            <HabitWeekBar habitId={habit.id} completions={completions} />
          </View>
        </View>
      </View>
      <Pressable
        onPress={handleCheckPress}
        disabled={isToggling}
        className="w-10 h-10 rounded-full items-center justify-center mr-3"
        style={{
          backgroundColor: isTodayCompleted ? '#22c55e' : 'rgba(255,255,255,0.1)',
          opacity: isToggling ? 0.7 : 1,
        }}
        accessibilityRole="button"
        accessibilityLabel={isTodayCompleted ? 'Mark not done' : 'Mark done for today'}>
        {isTodayCompleted ? (
          <MaterialIcons name="check" size={22} color="#fff" />
        ) : (
          <MaterialIcons name="add" size={24} color="#9BA1A6" />
        )}
      </Pressable>
    </Pressable>
  );
}
