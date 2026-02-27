import { scheduleReminder, cancelReminder, rescheduleReminder } from '@/lib/notifications';
import { supabase } from '@/lib/supabase';
import { pendingPenaltyKeys, taskKeys } from '@/lib/query-keys';
import type { Database } from '@/types/supabase';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

type TaskRow = Database['public']['Tables']['tasks']['Row'];
type TaskInsert = Database['public']['Tables']['tasks']['Insert'];

async function fetchTasks(
  userId: string | undefined,
  listId?: string | null
): Promise<TaskRow[]> {
  if (!userId) return [];
  let q = supabase
    .from('tasks')
    .select(
      'id, user_id, title, description, due_date, priority, completed, list_id, penalty_type, penalty_id, penalty_completed_at, created_at, updated_at'
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (listId === null) {
    q = q.is('list_id', null);
  } else if (listId !== undefined && typeof listId === 'string') {
    q = q.eq('list_id', listId);
  }
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return data ?? [];
}

async function fetchTasksPage(
  userId: string | undefined,
  listId: string | null | undefined,
  cursor: string | null,
  limit: number
): Promise<TaskRow[]> {
  if (!userId) return [];
  let q = supabase
    .from('tasks')
    .select(
      'id, user_id, title, description, due_date, priority, completed, list_id, penalty_type, penalty_id, penalty_completed_at, created_at, updated_at'
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (cursor) {
    q = q.lt('created_at', cursor);
  }

  if (listId === null) {
    q = q.is('list_id', null);
  } else if (listId !== undefined && typeof listId === 'string') {
    q = q.eq('list_id', listId);
  }

  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return data ?? [];
}

export function useTasks(userId: string | undefined, listId?: string | null) {
  const queryClient = useQueryClient();

  const {
    data: tasks = [],
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: taskKeys.byList(userId, listId),
    queryFn: () => fetchTasks(userId, listId),
    enabled: !!userId,
  });

  const createMutation = useMutation({
    mutationFn: async (input: {
      title: string;
      description?: string | null;
      due_date?: string | null;
      priority?: string | null;
      penalty_type?: string | null;
      penalty_id?: string | null;
      list_id?: string | null;
      label_ids?: string[];
    }) => {
      if (!userId) throw new Error('Not signed in');
      const row: TaskInsert = {
        user_id: userId,
        title: input.title.trim(),
        description: input.description?.trim() || null,
        due_date: input.due_date ?? null,
        priority: input.priority ?? 'none',
        penalty_type: input.penalty_type ?? null,
        penalty_id: input.penalty_id ?? null,
        list_id: input.list_id ?? null,
      };
      const { data, error } = await supabase
        .from('tasks')
        .insert(row)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      const taskId = data.id;
      const labelIds = input.label_ids?.filter(Boolean) ?? [];
      if (labelIds.length > 0) {
        const { error: labelError } = await supabase
          .from('task_labels')
          .insert(labelIds.map((label_id) => ({ task_id: taskId, label_id })));
        if (labelError) throw new Error(labelError.message);
      }

      // Schedule reminder locally (DB may not have reminder_notification_id / remind_at columns)
      if (data.due_date) {
        const triggerAt = new Date(data.due_date);
        if (!Number.isNaN(triggerAt.getTime())) {
          await scheduleReminder({
            id: taskId,
            title: data.title,
            body: undefined,
            triggerAt,
          });
        }
      }
      return taskId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: taskKeys.all(userId) });
      queryClient.invalidateQueries({ queryKey: pendingPenaltyKeys.all(userId) });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      taskId,
      updates,
    }: {
      taskId: string;
      updates: {
        completed?: boolean;
        priority?: string | null;
        title?: string;
        description?: string | null;
        due_date?: string | null;
        penalty_type?: string | null;
        penalty_id?: string | null;
        penalty_completed_at?: string | null;
        list_id?: string | null;
      };
    }) => {
      if (!userId) throw new Error('Not signed in');
      const existing = tasks.find((t) => t.id === taskId);
      const { error } = await supabase
        .from('tasks')
        .update(updates)
        .eq('id', taskId)
        .eq('user_id', userId);
      if (error) throw new Error(error.message);

      // Handle reminder reschedule/cancel when due_date changes (local only; DB may not have reminder columns)
      if (existing && Object.prototype.hasOwnProperty.call(updates, 'due_date')) {
        const newDue = updates.due_date;
        const oldNotificationId = (existing as { reminder_notification_id?: string | null }).reminder_notification_id ?? null;
        if (newDue == null) {
          if (oldNotificationId) await cancelReminder(oldNotificationId);
        } else {
          const triggerAt = new Date(newDue);
          if (!Number.isNaN(triggerAt.getTime())) {
            const title = updates.title ?? existing.title;
            await rescheduleReminder(oldNotificationId, {
              id: taskId,
              title,
              body: undefined,
              triggerAt,
            });
          }
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: taskKeys.all(userId) });
      queryClient.invalidateQueries({ queryKey: pendingPenaltyKeys.all(userId) });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (taskId: string) => {
      if (!userId) throw new Error('Not signed in');
      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', taskId)
        .eq('user_id', userId);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: taskKeys.all(userId) });
      queryClient.invalidateQueries({ queryKey: pendingPenaltyKeys.all(userId) });
    },
  });

  const markPenaltyDone = async (taskId: string): Promise<{ error: string | null }> => {
    const now = new Date();
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    return updateTask(taskId, {
      penalty_completed_at: now.toISOString(),
      due_date: tomorrow.toISOString(),
    });
  };

  const createTask = async (input: {
    title: string;
    description?: string | null;
    due_date?: string | null;
    priority?: string | null;
    penalty_type?: string | null;
    penalty_id?: string | null;
    list_id?: string | null;
    label_ids?: string[];
  }): Promise<{ error: string | null; taskId?: string }> => {
    try {
      const taskId = await createMutation.mutateAsync(input);
      return { error: null, taskId };
    } catch (e) {
      return {
        error: e instanceof Error ? e.message : 'Failed to create task',
      };
    }
  };

  const updateTask = async (
    taskId: string,
    updates: {
      completed?: boolean;
      priority?: string | null;
      title?: string;
      description?: string | null;
      due_date?: string | null;
      penalty_type?: string | null;
      penalty_id?: string | null;
      penalty_completed_at?: string | null;
      list_id?: string | null;
    }
  ): Promise<{ error: string | null }> => {
    try {
      await updateMutation.mutateAsync({ taskId, updates });
      return { error: null };
    } catch (e) {
      return {
        error: e instanceof Error ? e.message : 'Failed to update task',
      };
    }
  };

  const deleteTask = async (taskId: string): Promise<{ error: string | null }> => {
    try {
      await deleteMutation.mutateAsync(taskId);
      return { error: null };
    } catch (e) {
      return {
        error: e instanceof Error ? e.message : 'Failed to delete task',
      };
    }
  };

  const error = queryError ? queryError.message : null;

  return {
    tasks,
    loading,
    error,
    createTask,
    updateTask,
    deleteTask,
    markPenaltyDone,
    refetch,
  };
}

export function useInfiniteTasks(
  userId: string | undefined,
  listId: string | null | undefined,
  pageSize = 20
) {
  const {
    data,
    isLoading,
    isError,
    error,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    refetch,
  } = useInfiniteQuery({
    queryKey: taskKeys.infiniteByList(userId, listId),
    queryFn: ({ pageParam }) =>
      fetchTasksPage(
        userId,
        listId,
        typeof pageParam === 'string' ? pageParam : null,
        pageSize
      ),
    getNextPageParam: (lastPage) =>
      lastPage.length < pageSize ? undefined : lastPage[lastPage.length - 1]?.created_at ?? undefined,
    enabled: !!userId,
  });

  const tasks = ((data?.pages as TaskRow[][] | undefined) ?? []).flat();

  return {
    tasks,
    loading: isLoading,
    error: isError ? (error instanceof Error ? error.message : 'Failed to load tasks') : null,
    hasNextPage: !!hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    refetch,
  };
}
