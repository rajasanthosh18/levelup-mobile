import { CreateHabitForm } from '@/components/create-habit-form';
import { HabitCard } from '@/components/habit-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuthContext } from '@/hooks/use-auth-context';
import {
  useHabits,
  getStreakForHabit,
  isDueToday,
} from '@/hooks/use-habits';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function getWeekDates(): { date: Date; label: string; isToday: boolean }[] {
  const today = new Date();
  const dayOfWeek = today.getDay();
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(today);
  monday.setDate(today.getDate() + mondayOffset);
  const out: { date: Date; label: string; isToday: boolean }[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    out.push({
      date: d,
      label: DAY_LABELS[i],
      isToday: d.toDateString() === today.toDateString(),
    });
  }
  return out;
}

function formatHeaderDate(): string {
  const d = new Date();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[d.getMonth()]} ${d.getDate()}`;
}

export default function HabitsScreen() {
  const insets = useSafeAreaInsets();
  const { session } = useAuthContext();
  const userId = session?.user?.id;
  const {
    habits,
    completions,
    loading,
    error,
    createHabit,
    toggleCompletion,
    isTodayCompleted,
    getStreakForHabit,
  } = useHabits(userId);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [allHabitsOpen, setAllHabitsOpen] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const weekDates = useMemo(() => getWeekDates(), []);

  const habitsDueToday = useMemo(
    () => habits.filter((h) => isDueToday(h)),
    [habits, isDueToday]
  );
  const habitsNotDueToday = useMemo(
    () => habits.filter((h) => !isDueToday(h)),
    [habits, isDueToday]
  );

  const handleToggleToday = useCallback(
    async (habitId: string) => {
      setTogglingId(habitId);
      await toggleCompletion(habitId);
      setTogglingId(null);
    },
    [toggleCompletion]
  );

  const handleCreateHabit = useCallback(
    async (input: {
      title: string;
      description?: string | null;
      frequency_type: 'daily' | 'days_of_week' | 'times_per_week';
      frequency_value: unknown;
      color: string | null;
      icon: string | null;
    }) => {
      return createHabit({
        title: input.title,
        description: input.description,
        frequency_type: input.frequency_type,
        frequency_value: input.frequency_value as Parameters<typeof createHabit>[0]['frequency_value'],
        color: input.color,
        icon: input.icon,
      });
    },
    [createHabit]
  );

  if (error) {
    return (
      <ThemedView className="flex-1 bg-[#151718] px-4 pt-4">
        <ThemedText type="subtitle" className="mb-4">
          Habits
        </ThemedText>
        <ThemedText className="text-sm text-red-400">{error}</ThemedText>
      </ThemedView>
    );
  }

  if (loading) {
    return (
      <ThemedView className="flex-1 bg-[#151718] px-4 pt-4">
        <ThemedText type="subtitle" className="mb-4">
          Habits
        </ThemedText>
        <ActivityIndicator className="my-6" color="#a78bfa" />
      </ThemedView>
    );
  }

  return (
    <ThemedView className="flex-1 bg-[#151718]">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 8,
          paddingBottom: insets.bottom + 100,
        }}
        showsVerticalScrollIndicator={false}>
        <View className="flex-row items-baseline justify-between mb-4">
          <ThemedText type="subtitle">Habits</ThemedText>
          <ThemedText style={{ fontSize: 14, color: '#9BA1A6' }}>{formatHeaderDate()}</ThemedText>
        </View>

        <View className="flex-row justify-between mb-4 px-1">
          {weekDates.map(({ date, label, isToday }) => (
            <View key={label} className="items-center">
              <ThemedText
                style={{
                  fontSize: 12,
                  color: isToday ? '#a78bfa' : '#9BA1A6',
                  fontWeight: isToday ? '700' : '500',
                }}>
                {label}
              </ThemedText>
              <ThemedText
                style={{
                  fontSize: 14,
                  color: isToday ? '#ECEDEE' : '#9BA1A6',
                  fontWeight: isToday ? '700' : '400',
                  marginTop: 2,
                }}>
                {date.getDate()}
              </ThemedText>
            </View>
          ))}
        </View>

        {habitsDueToday.length === 0 && habitsNotDueToday.length === 0 ? (
          <View className="py-12 items-center">
            <MaterialIcons name="repeat" size={48} color="#374151" />
            <ThemedText className="text-base text-[#9BA1A6] mt-4 text-center px-6">
              No habits yet — tap + to start
            </ThemedText>
          </View>
        ) : (
          <>
            {habitsDueToday.map((habit) => {
              const { current } = getStreakForHabit(habit.id, completions, habit);
              return (
                <HabitCard
                  key={habit.id}
                  habit={habit}
                  completions={completions}
                  currentStreak={current}
                  onToggleToday={handleToggleToday}
                  isTodayCompleted={isTodayCompleted(habit.id)}
                  isToggling={togglingId === habit.id}
                />
              );
            })}

            {habitsNotDueToday.length > 0 && (
              <Pressable
                onPress={() => setAllHabitsOpen((v) => !v)}
                className="flex-row items-center justify-between py-3 mt-2 border-t border-white/5">
                <ThemedText style={{ fontSize: 12, fontWeight: '700', color: '#9BA1A6', letterSpacing: 0.5 }}>
                  ALL HABITS
                </ThemedText>
                <MaterialIcons
                  name={allHabitsOpen ? 'expand-less' : 'chevron-right'}
                  size={24}
                  color="#9BA1A6"
                />
              </Pressable>
            )}
            {allHabitsOpen &&
              habitsNotDueToday.map((habit) => {
                const { current } = getStreakForHabit(habit.id, completions, habit);
                return (
                  <HabitCard
                    key={habit.id}
                    habit={habit}
                    completions={completions}
                    currentStreak={current}
                    onToggleToday={handleToggleToday}
                    isTodayCompleted={isTodayCompleted(habit.id)}
                    isToggling={togglingId === habit.id}
                  />
                );
              })}
          </>
        )}
      </ScrollView>

      <Pressable
        style={{
          position: 'absolute',
          right: 20,
          bottom: insets.bottom + 72,
          width: 56,
          height: 56,
          borderRadius: 28,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#a78bfa',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.3,
          shadowRadius: 4,
          elevation: 8,
        }}
        onPress={() => setCreateModalVisible(true)}>
        <MaterialIcons name="add" size={32} color="#fff" />
      </Pressable>

      <Modal
        visible={createModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setCreateModalVisible(false)}>
        <Pressable
          style={{
            ...StyleSheet.absoluteFillObject,
            backgroundColor: 'rgba(0,0,0,0.5)',
          }}
          onPress={() => setCreateModalVisible(false)}
        />
        <View style={{ flex: 1 }}>
          <KeyboardAvoidingView
            style={{ flex: 1, justifyContent: 'flex-end' }}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={insets.top}>
            <Pressable
              style={{
                backgroundColor: '#151718',
                borderTopLeftRadius: 20,
                borderTopRightRadius: 20,
                paddingBottom: insets.bottom,
              }}
              onPress={(e) => e.stopPropagation()}>
              <View className="flex-row justify-end px-4 pt-2 pb-2">
                <Pressable hitSlop={12} onPress={() => setCreateModalVisible(false)}>
                  <MaterialIcons name="close" size={24} color="#ECEDEE" />
                </Pressable>
              </View>
              <CreateHabitForm
                onSubmit={handleCreateHabit}
                onSuccess={() => setCreateModalVisible(false)}
                showError
                autoFocus
                keyboardManagedByParent
              />
            </Pressable>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </ThemedView>
  );
}
