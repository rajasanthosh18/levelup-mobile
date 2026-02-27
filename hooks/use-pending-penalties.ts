import { supabase } from '@/lib/supabase';
import { pendingPenaltyKeys } from '@/lib/query-keys';
import type { Database } from '@/types/supabase';
import { useQuery } from '@tanstack/react-query';

type TaskRow = Database['public']['Tables']['tasks']['Row'];

async function fetchPendingPenalties(
  userId: string | undefined
): Promise<TaskRow[]> {
  if (!userId) return [];
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from('tasks')
    .select(
      'id, user_id, title, due_date, completed, penalty_type, penalty_id, penalty_completed_at, created_at'
    )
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
    queryKey: pendingPenaltyKeys.all(userId),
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
