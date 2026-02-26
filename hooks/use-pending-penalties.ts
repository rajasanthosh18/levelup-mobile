import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/supabase';
import { useQuery } from '@tanstack/react-query';
import { pendingPenaltiesQueryKey } from './use-tasks';

type TaskRow = Database['public']['Tables']['tasks']['Row'];

async function fetchPendingPenalties(
  userId: string | undefined
): Promise<TaskRow[]> {
  if (!userId) return [];
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('user_id', userId)
    .lt('due_date', now)
    .eq('completed', false)
    .not('penalty_type', 'is', null)
    .is('penalty_completed_at', null)
    .order('due_date', { ascending: false });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export function usePendingPenalties(userId: string | undefined) {
  const {
    data: pendingPenalties = [],
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: pendingPenaltiesQueryKey(userId),
    queryFn: () => fetchPendingPenalties(userId),
    enabled: !!userId,
  });

  const error = queryError ? queryError.message : null;

  return {
    pendingPenalties,
    loading,
    error,
    refetch,
  };
}
