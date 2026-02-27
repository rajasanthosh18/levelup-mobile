import { useAuthContext } from '@/hooks/use-auth-context';
import { useHabits } from '@/hooks/use-habits';

export interface HabitDetailState {
  habit: ReturnType<typeof useHabits>['habits'][number] | null;
  completions: ReturnType<typeof useHabits>['completions'];
  loading: boolean;
  error: string | null;
  currentStreak: number;
  longestStreak: number;
  totalCompletions: number;
  updateHabit: ReturnType<typeof useHabits>['updateHabit'];
  deleteHabit: ReturnType<typeof useHabits>['deleteHabit'];
}

export function useHabitDetail(habitId: string | undefined): HabitDetailState {
  const { session } = useAuthContext();
  const userId = session?.user?.id;

  const {
    habits,
    completions,
    loading,
    error,
    updateHabit,
    deleteHabit,
    getStreakForHabit,
  } = useHabits(userId);

  const habit = habitId ? habits.find((h) => h.id === habitId) ?? null : null;

  const { current: currentStreak, longest: longestStreak } = habit
    ? getStreakForHabit(habit.id, completions, habit)
    : { current: 0, longest: 0 };

  const totalCompletions = habit
    ? completions.filter((c) => c.habit_id === habit.id).length
    : 0;

  return {
    habit,
    completions,
    loading,
    error,
    currentStreak,
    longestStreak,
    totalCompletions,
    updateHabit,
    deleteHabit,
  };
}

