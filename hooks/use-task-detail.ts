import { useAuthContext } from '@/hooks/use-auth-context';
import { useLabels, useTaskLabels } from '@/hooks/use-labels';
import { useLists } from '@/hooks/use-lists';
import { useTasks } from '@/hooks/use-tasks';
import { useUserPenalties } from '@/hooks/use-user-penalties';
import type { Database } from '@/types/supabase';
import type { TaskPriority } from '@/types/supabase';

type TaskRow = Database['public']['Tables']['tasks']['Row'];

function getTaskPenaltyLabel(
  task: TaskRow,
  userPenalties: { id: string; name: string }[]
): string {
  if (task.penalty_id) {
    const up = userPenalties.find((p) => p.id === task.penalty_id);
    if (up) return up.name;
  }
  if (task.penalty_type) {
    return task.penalty_type === 'custom' ? 'Custom' : task.penalty_type;
  }
  return '';
}

export interface TaskDetailState {
  task: TaskRow | null;
  priority: TaskPriority;
  dueDate: Date | null;
  isMissed: boolean;
  hasPenalty: boolean;
  hasPendingPenalty: boolean;
  penaltyLabel: string;
  tasksLoading: boolean;
  listsLoading: boolean;
  labelsLoading: boolean;
  penaltiesLoading: boolean;
  taskLabelsLoading: boolean;
  loading: boolean;
  error: string | null;
  lists: ReturnType<typeof useLists>['lists'];
  createList: ReturnType<typeof useLists>['createList'];
  labels: ReturnType<typeof useLabels>['labels'];
  createLabel: ReturnType<typeof useLabels>['createLabel'];
  labelIds: ReturnType<typeof useTaskLabels>['labelIds'];
  setLabels: ReturnType<typeof useTaskLabels>['setLabels'];
  updateTask: ReturnType<typeof useTasks>['updateTask'];
  deleteTask: ReturnType<typeof useTasks>['deleteTask'];
  markPenaltyDone: ReturnType<typeof useTasks>['markPenaltyDone'];
}

export function useTaskDetail(taskId: string | undefined): TaskDetailState {
  const { session } = useAuthContext();
  const userId = session?.user?.id;

  const {
    tasks,
    loading: tasksLoading,
    error: tasksError,
    updateTask,
    deleteTask,
    markPenaltyDone,
  } = useTasks(userId);
  const { userPenalties, loading: penaltiesLoading, error: penaltiesError } =
    useUserPenalties(userId);
  const { lists, loading: listsLoading, error: listsError, createList } = useLists(userId);
  const { labels, loading: labelsLoading, error: labelsError, createLabel } = useLabels(userId);
  const {
    labelIds,
    loading: taskLabelsLoading,
    setLabels,
  } = useTaskLabels(taskId, userId);

  const task = taskId ? tasks.find((t) => t.id === taskId) ?? null : null;
  const priority = (task?.priority ?? 'none') as TaskPriority;
  const dueDate = task?.due_date ? new Date(task.due_date) : null;
  const now = new Date();
  const isMissed = !!task && !!dueDate && dueDate < now && !task.completed;
  const hasPenalty = !!task && (task.penalty_id != null || task.penalty_type != null);
  const hasPendingPenalty =
    !!task && isMissed && (!!task.penalty_type || !!task.penalty_id) && !task.penalty_completed_at;
  const penaltyLabel = task ? getTaskPenaltyLabel(task, userPenalties) : '';

  const loading =
    tasksLoading || listsLoading || labelsLoading || penaltiesLoading || taskLabelsLoading;

  const error =
    tasksError ||
    listsError ||
    labelsError ||
    penaltiesError ||
    null;

  return {
    task,
    priority,
    dueDate,
    isMissed,
    hasPenalty,
    hasPendingPenalty,
    penaltyLabel,
    tasksLoading,
    listsLoading,
    labelsLoading,
    penaltiesLoading,
    taskLabelsLoading,
    loading,
    error,
    lists,
    createList,
    labels,
    createLabel,
    labelIds,
    setLabels,
    updateTask,
    deleteTask,
    markPenaltyDone,
  };
}

