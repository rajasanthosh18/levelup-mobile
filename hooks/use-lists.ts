import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/supabase';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

type ListRow = Database['public']['Tables']['lists']['Row'];
type ListInsert = Database['public']['Tables']['lists']['Insert'];
type ListUpdate = Database['public']['Tables']['lists']['Update'];

export const listsQueryKey = (userId: string | undefined) => ['lists', userId] as const;

async function fetchLists(userId: string | undefined): Promise<ListRow[]> {
  if (!userId) return [];
  const { data, error } = await supabase
    .from('lists')
    .select('*')
    .eq('user_id', userId)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export function useLists(userId: string | undefined) {
  const queryClient = useQueryClient();

  const {
    data: lists = [],
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: listsQueryKey(userId),
    queryFn: () => fetchLists(userId),
    enabled: !!userId,
  });

  const createMutation = useMutation({
    mutationFn: async (input: { name: string; color?: string; icon?: string }) => {
      if (!userId) throw new Error('Not signed in');
      const count = lists.length;
      const row: ListInsert = {
        user_id: userId,
        name: input.name.trim(),
        color: input.color ?? '#a78bfa',
        icon: input.icon ?? 'list',
        sort_order: count,
      };
      const { data, error } = await supabase.from('lists').insert(row).select('id').single();
      if (error) throw new Error(error.message);
      return data.id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: listsQueryKey(userId) });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      listId,
      updates,
    }: {
      listId: string;
      updates: Partial<Pick<ListUpdate, 'name' | 'color' | 'icon' | 'sort_order'>>;
    }) => {
      if (!userId) throw new Error('Not signed in');
      const { error } = await supabase
        .from('lists')
        .update(updates)
        .eq('id', listId)
        .eq('user_id', userId);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: listsQueryKey(userId) });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (listId: string) => {
      if (!userId) throw new Error('Not signed in');
      const { error } = await supabase
        .from('lists')
        .delete()
        .eq('id', listId)
        .eq('user_id', userId);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: listsQueryKey(userId) });
    },
  });

  const createList = async (input: {
    name: string;
    color?: string;
    icon?: string;
  }): Promise<{ error: string | null; id?: string }> => {
    try {
      const id = await createMutation.mutateAsync(input);
      return { error: null, id };
    } catch (e) {
      return {
        error: e instanceof Error ? e.message : 'Failed to create list',
      };
    }
  };

  const updateList = async (
    listId: string,
    updates: Partial<Pick<ListUpdate, 'name' | 'color' | 'icon' | 'sort_order'>>
  ): Promise<{ error: string | null }> => {
    try {
      await updateMutation.mutateAsync({ listId, updates });
      return { error: null };
    } catch (e) {
      return {
        error: e instanceof Error ? e.message : 'Failed to update list',
      };
    }
  };

  const deleteList = async (listId: string): Promise<{ error: string | null }> => {
    try {
      await deleteMutation.mutateAsync(listId);
      return { error: null };
    } catch (e) {
      return {
        error: e instanceof Error ? e.message : 'Failed to delete list',
      };
    }
  };

  const error = queryError ? queryError.message : null;

  return {
    lists,
    loading,
    error,
    createList,
    updateList,
    deleteList,
    refetch,
  };
}
