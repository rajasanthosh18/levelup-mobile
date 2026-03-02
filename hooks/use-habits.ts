import { supabase } from '@/lib/supabase';
import { habitCompletionKeys, habitKeys } from '@/lib/query-keys';
import type { Database } from '@/types/supabase';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

type HabitRow = Database['public']['Tables']['habits']['Row'];
type HabitInsert = Database['public']['Tables']['habits']['Insert'];
type HabitUpdate = Database['public']['Tables']['habits']['Update'];
type HabitCompletionRow = Database['public']['Tables']['habit_completions']['Row'];
type HabitCompletionInsert = Database['public']['Tables']['habit_completions']['Insert'];

async function fetchHabits(userId: string | undefined): Promise<HabitRow[]> {
  if (!userId) return [];
  const { data, error } = await supabase
    .from('habits')
    .select('id, user_id, title, description, frequency_type, frequency_value, color, icon, is_archived, start_date, created_at, updated_at')
    .eq('user_id', userId)
    .eq('is_archived', false)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return data ?? [];
}

async function fetchHabitCompletions(
  userId: string | undefined
): Promise<HabitCompletionRow[]> {
  if (!userId) return [];
  const since = new Date();
  since.setDate(since.getDate() - 60);
  const sinceStr = since.toISOString().slice(0, 10);
  const { data, error } = await supabase
    .from('habit_completions')
    .select('id, habit_id, user_id, completed_date, created_at')
    .eq('user_id', userId)
    .gte('completed_date', sinceStr)
    .order('completed_date', { ascending: false });
  if (error) throw new Error(error.message);
  return data ?? [];
}

function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

function getDayOfWeek(date: Date): number {
  return date.getDay();
}

export function isDueToday(habit: HabitRow): boolean {
  const type = habit.frequency_type;
  if (type === 'daily') return true;
  if (type === 'days_of_week') {
    const value = habit.frequency_value as { days?: number[] } | null;
    const days = value?.days ?? [];
    const today = getDayOfWeek(new Date());
    return days.includes(today);
  }
  if (type === 'times_per_week') return true;
  return true;
}

export function getStreakForHabit(
  habitId: string,
  completions: HabitCompletionRow[],
  _habit: HabitRow
): { current: number; longest: number } {
  const byHabit = completions
    .filter((c) => c.habit_id === habitId)
    .map((c) => c.completed_date);
  const completedSet = new Set(byHabit);
  const uniqueDates = [...completedSet].sort().reverse(); // newest first

  const todayStr = getTodayDateString();
  const MS_PER_DAY = 86400000;

  // Current streak: count consecutive days ending today (including today)
  let current = 0;
  const todayInSet = completedSet.has(todayStr);
  if (todayInSet) {
    // Use timestamp math to avoid invalid dates from setUTCDate (e.g. RangeError in toISOString)
    let checkTs = Date.UTC(
      parseInt(todayStr.slice(0, 4), 10),
      parseInt(todayStr.slice(5, 7), 10) - 1,
      parseInt(todayStr.slice(8, 10), 10)
    );
    if (Number.isFinite(checkTs)) {
      for (let i = 0; i < 365; i++) {
        const d = new Date(checkTs);
        const dateStr = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
        if (!completedSet.has(dateStr)) break;
        current++;
        checkTs -= MS_PER_DAY;
      }
    }
  }

  // Longest streak: walk sorted dates and track longest run of consecutive days
  let longest = 0;
  let run = 0;
  for (let i = 0; i < uniqueDates.length; i++) {
    const d = uniqueDates[i];
    const prev = i > 0 ? uniqueDates[i - 1] : null;
    const prevTs = prev ? new Date(prev + 'Z').getTime() : null;
    const currTs = new Date(d + 'Z').getTime();
    if (!Number.isFinite(currTs)) continue;
    const dayDiff =
      prev !== null && Number.isFinite(prevTs)
        ? Math.round((prevTs - currTs) / MS_PER_DAY)
        : 1;
    if (dayDiff === 1) {
      run++;
    } else {
      run = 1;
    }
    longest = Math.max(longest, run);
  }

  return { current, longest };
}

export function useHabits(userId: string | undefined) {
  const queryClient = useQueryClient();

  const {
    data: habits = [],
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: habitKeys.all(userId),
    queryFn: () => fetchHabits(userId),
    enabled: !!userId,
  });

  const {
    data: completions = [],
    refetch: refetchCompletions,
  } = useQuery({
    queryKey: habitCompletionKeys.all(userId),
    queryFn: () => fetchHabitCompletions(userId),
    enabled: !!userId,
  });

  const createMutation = useMutation({
    mutationFn: async (input: {
      title: string;
      description?: string | null;
      frequency_type?: string;
      frequency_value?: HabitInsert['frequency_value'];
      color?: string | null;
      icon?: string | null;
      start_date?: string | null;
    }) => {
      if (!userId) throw new Error('Not signed in');
      const row: HabitInsert = {
        user_id: userId,
        title: input.title.trim(),
        description: input.description?.trim() || null,
        frequency_type: input.frequency_type ?? 'daily',
        frequency_value: input.frequency_value ?? null,
        color: input.color ?? '#a78bfa',
        icon: input.icon ?? 'repeat',
        start_date: input.start_date ?? null,
      };
      const { data, error } = await supabase.from('habits').insert(row).select('id').single();
      if (error) throw new Error(error.message);
      return data.id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: habitKeys.all(userId) });
      queryClient.invalidateQueries({ queryKey: habitCompletionKeys.all(userId) });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      habitId,
      updates,
    }: {
      habitId: string;
      updates: HabitUpdate;
    }) => {
      if (!userId) throw new Error('Not signed in');
      const { error } = await supabase
        .from('habits')
        .update(updates)
        .eq('id', habitId)
        .eq('user_id', userId);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: habitKeys.all(userId) });
      queryClient.invalidateQueries({ queryKey: habitCompletionKeys.all(userId) });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (habitId: string) => {
      if (!userId) throw new Error('Not signed in');
      const { error } = await supabase
        .from('habits')
        .delete()
        .eq('id', habitId)
        .eq('user_id', userId);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: habitKeys.all(userId) });
      queryClient.invalidateQueries({ queryKey: habitCompletionKeys.all(userId) });
    },
  });

  const toggleCompletionMutation = useMutation({
    mutationFn: async ({ habitId, date }: { habitId: string; date: string }) => {
      if (!userId) throw new Error('Not signed in');
      const { data: existing } = await supabase
        .from('habit_completions')
        .select('id')
        .eq('habit_id', habitId)
        .eq('user_id', userId)
        .eq('completed_date', date)
        .maybeSingle();
      if (existing) {
        const { error } = await supabase
          .from('habit_completions')
          .delete()
          .eq('id', existing.id)
          .eq('user_id', userId);
        if (error) throw new Error(error.message);
        return { added: false };
      }
      const row: HabitCompletionInsert = {
        habit_id: habitId,
        user_id: userId,
        completed_date: date,
      };
      const { error } = await supabase.from('habit_completions').insert(row);
      if (error) throw new Error(error.message);
      return { added: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: habitCompletionKeys.all(userId) });
    },
  });

  const isTodayCompleted = (habitId: string): boolean => {
    const today = getTodayDateString();
    return completions.some(
      (c) => c.habit_id === habitId && c.completed_date === today
    );
  };

  const createHabit = async (input: {
    title: string;
    description?: string | null;
    frequency_type?: string;
    frequency_value?: HabitInsert['frequency_value'];
    color?: string | null;
    icon?: string | null;
    start_date?: string | null;
  }): Promise<{ error: string | null; habitId?: string }> => {
    try {
      const habitId = await createMutation.mutateAsync(input);
      return { error: null, habitId };
    } catch (e) {
      return {
        error: e instanceof Error ? e.message : 'Failed to create habit',
      };
    }
  };

  const updateHabit = async (
    habitId: string,
    updates: HabitUpdate
  ): Promise<{ error: string | null }> => {
    try {
      await updateMutation.mutateAsync({ habitId, updates });
      return { error: null };
    } catch (e) {
      return {
        error: e instanceof Error ? e.message : 'Failed to update habit',
      };
    }
  };

  const archiveHabit = async (habitId: string): Promise<{ error: string | null }> => {
    return updateHabit(habitId, { is_archived: true });
  };

  const deleteHabit = async (habitId: string): Promise<{ error: string | null }> => {
    try {
      await deleteMutation.mutateAsync(habitId);
      return { error: null };
    } catch (e) {
      return {
        error: e instanceof Error ? e.message : 'Failed to delete habit',
      };
    }
  };

  const toggleCompletion = async (
    habitId: string,
    date?: string
  ): Promise<{ error: string | null }> => {
    const d = date ?? getTodayDateString();
    try {
      await toggleCompletionMutation.mutateAsync({ habitId, date: d });
      return { error: null };
    } catch (e) {
      return {
        error: e instanceof Error ? e.message : 'Failed to toggle completion',
      };
    }
  };

  const error = queryError ? queryError.message : null;

  const habitSummaries = habits.map((habit) => {
    const { current } = getStreakForHabit(habit.id, completions, habit);
    const todayCompleted = isTodayCompleted(habit.id);
    return {
      habitId: habit.id,
      currentStreak: current,
      isTodayCompleted: todayCompleted,
    };
  });

  return {
    habits,
    completions,
    loading,
    error,
    createHabit,
    updateHabit,
    archiveHabit,
    deleteHabit,
    toggleCompletion,
    isTodayCompleted,
    getStreakForHabit,
    habitSummaries,
    refetch,
    refetchCompletions,
  };
}
