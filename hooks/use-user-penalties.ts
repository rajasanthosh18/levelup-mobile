import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/supabase';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

type UserPenaltyRow = Database['public']['Tables']['user_penalties']['Row'];
type UserPenaltyInsert = Database['public']['Tables']['user_penalties']['Insert'];

const userPenaltiesQueryKey = (userId: string | undefined) =>
  ['userPenalties', userId] as const;

async function fetchUserPenalties(
  userId: string | undefined
): Promise<UserPenaltyRow[]> {
  if (!userId) return [];
  const { data, error } = await supabase
    .from('user_penalties')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export function useUserPenalties(userId: string | undefined) {
  const {
    data: userPenalties = [],
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: userPenaltiesQueryKey(userId),
    queryFn: () => fetchUserPenalties(userId),
    enabled: !!userId,
  });

  const error = queryError ? queryError.message : null;

  return {
    userPenalties,
    loading,
    error,
    refetch,
  };
}

export function useCreateUserPenalty(userId: string | undefined) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async (name: string) => {
      if (!userId) throw new Error('Not signed in');
      const row: UserPenaltyInsert = {
        user_id: userId,
        name: name.trim(),
      };
      const { data, error } = await supabase
        .from('user_penalties')
        .insert(row)
        .select('id')
        .single();
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userPenaltiesQueryKey(userId) });
    },
  });

  const createUserPenalty = async (
    name: string
  ): Promise<{ error: string | null; id?: string }> => {
    try {
      const data = await mutation.mutateAsync(name.trim());
      return { error: null, id: data.id };
    } catch (e) {
      return {
        error: e instanceof Error ? e.message : 'Failed to create penalty',
      };
    }
  };

  return {
    createUserPenalty,
    isCreating: mutation.isPending,
    error: mutation.error ? (mutation.error as Error).message : null,
  };
}

export { userPenaltiesQueryKey };
