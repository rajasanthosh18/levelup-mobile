import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/supabase';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

type LabelRow = Database['public']['Tables']['labels']['Row'];
type LabelInsert = Database['public']['Tables']['labels']['Insert'];
type LabelUpdate = Database['public']['Tables']['labels']['Update'];

export const labelsQueryKey = (userId: string | undefined) => ['labels', userId] as const;
export const taskLabelsQueryKey = (taskId: string | undefined) =>
  ['taskLabels', taskId] as const;

async function fetchLabels(userId: string | undefined): Promise<LabelRow[]> {
  if (!userId) return [];
  const { data, error } = await supabase
    .from('labels')
    .select('*')
    .eq('user_id', userId)
    .order('name', { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}

async function fetchTaskLabelIds(
  taskId: string | undefined,
  userId: string | undefined
): Promise<string[]> {
  if (!taskId || !userId) return [];
  const { data, error } = await supabase
    .from('task_labels')
    .select('label_id')
    .eq('task_id', taskId);
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => r.label_id);
}

export function useLabels(userId: string | undefined) {
  const queryClient = useQueryClient();

  const {
    data: labels = [],
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: labelsQueryKey(userId),
    queryFn: () => fetchLabels(userId),
    enabled: !!userId,
  });

  const createMutation = useMutation({
    mutationFn: async (input: { name: string; color?: string }) => {
      if (!userId) throw new Error('Not signed in');
      const row: LabelInsert = {
        user_id: userId,
        name: input.name.trim(),
        color: input.color ?? '#9BA1A6',
      };
      const { data, error } = await supabase.from('labels').insert(row).select('id').single();
      if (error) throw new Error(error.message);
      return data.id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: labelsQueryKey(userId) });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      labelId,
      updates,
    }: {
      labelId: string;
      updates: Partial<Pick<LabelUpdate, 'name' | 'color'>>;
    }) => {
      if (!userId) throw new Error('Not signed in');
      const { error } = await supabase
        .from('labels')
        .update(updates)
        .eq('id', labelId)
        .eq('user_id', userId);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: labelsQueryKey(userId) });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (labelId: string) => {
      if (!userId) throw new Error('Not signed in');
      const { error } = await supabase
        .from('labels')
        .delete()
        .eq('id', labelId)
        .eq('user_id', userId);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: labelsQueryKey(userId) });
    },
  });

  const createLabel = async (input: {
    name: string;
    color?: string;
  }): Promise<{ error: string | null; id?: string }> => {
    try {
      const id = await createMutation.mutateAsync(input);
      return { error: null, id };
    } catch (e) {
      return {
        error: e instanceof Error ? e.message : 'Failed to create label',
      };
    }
  };

  const updateLabel = async (
    labelId: string,
    updates: Partial<Pick<LabelUpdate, 'name' | 'color'>>
  ): Promise<{ error: string | null }> => {
    try {
      await updateMutation.mutateAsync({ labelId, updates });
      return { error: null };
    } catch (e) {
      return {
        error: e instanceof Error ? e.message : 'Failed to update label',
      };
    }
  };

  const deleteLabel = async (labelId: string): Promise<{ error: string | null }> => {
    try {
      await deleteMutation.mutateAsync(labelId);
      return { error: null };
    } catch (e) {
      return {
        error: e instanceof Error ? e.message : 'Failed to delete label',
      };
    }
  };

  const error = queryError ? queryError.message : null;

  return {
    labels,
    loading,
    error,
    createLabel,
    updateLabel,
    deleteLabel,
    refetch,
  };
}

/** Labels assigned to a specific task; add/remove labels for that task */
export function useTaskLabels(taskId: string | undefined, userId: string | undefined) {
  const queryClient = useQueryClient();

  const {
    data: labelIds = [],
    isLoading: loading,
    refetch,
  } = useQuery({
    queryKey: taskLabelsQueryKey(taskId),
    queryFn: () => fetchTaskLabelIds(taskId, userId),
    enabled: !!taskId && !!userId,
  });

  const addMutation = useMutation({
    mutationFn: async (labelId: string) => {
      if (!taskId || !userId) throw new Error('Not signed in or no task');
      const { error } = await supabase.from('task_labels').insert({ task_id: taskId, label_id: labelId });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: taskLabelsQueryKey(taskId) });
      queryClient.invalidateQueries({ queryKey: ['tasks', userId] });
    },
  });

  const removeMutation = useMutation({
    mutationFn: async (labelId: string) => {
      if (!taskId || !userId) throw new Error('Not signed in or no task');
      const { error } = await supabase
        .from('task_labels')
        .delete()
        .eq('task_id', taskId)
        .eq('label_id', labelId);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: taskLabelsQueryKey(taskId) });
      queryClient.invalidateQueries({ queryKey: ['tasks', userId] });
    },
  });

  const setTaskLabels = useMutation({
    mutationFn: async (newLabelIds: string[]) => {
      if (!taskId || !userId) throw new Error('Not signed in or no task');
      const { error: delError } = await supabase
        .from('task_labels')
        .delete()
        .eq('task_id', taskId);
      if (delError) throw new Error(delError.message);
      if (newLabelIds.length > 0) {
        const rows = newLabelIds.map((label_id) => ({ task_id: taskId, label_id }));
        const { error: insError } = await supabase.from('task_labels').insert(rows);
        if (insError) throw new Error(insError.message);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: taskLabelsQueryKey(taskId) });
      queryClient.invalidateQueries({ queryKey: ['tasks', userId] });
    },
  });

  const addLabel = async (labelId: string): Promise<{ error: string | null }> => {
    try {
      await addMutation.mutateAsync(labelId);
      return { error: null };
    } catch (e) {
      return { error: e instanceof Error ? e.message : 'Failed to add label' };
    }
  };

  const removeLabel = async (labelId: string): Promise<{ error: string | null }> => {
    try {
      await removeMutation.mutateAsync(labelId);
      return { error: null };
    } catch (e) {
      return { error: e instanceof Error ? e.message : 'Failed to remove label' };
    }
  };

  const setLabels = async (newLabelIds: string[]): Promise<{ error: string | null }> => {
    try {
      await setTaskLabels.mutateAsync(newLabelIds);
      return { error: null };
    } catch (e) {
      return { error: e instanceof Error ? e.message : 'Failed to set labels' };
    }
  };

  return {
    labelIds,
    loading,
    addLabel,
    removeLabel,
    setLabels,
    refetch,
  };
}
