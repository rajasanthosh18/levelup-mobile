import { supabase } from "@/lib/supabase";
import { useCallback, useState } from "react";

/** Must match edge function ai-generate-tasks */
const MAX_PROMPT_LENGTH = 500;

const VALID_PRIORITIES = ["none", "low", "medium", "high"] as const;
type Priority = (typeof VALID_PRIORITIES)[number];

export interface AiGeneratedTask {
  title: string;
  description?: string | null;
  due_date?: string | null;
  priority?: Priority;
}

interface EdgeFunctionTask {
  title?: string;
  description?: string | null;
  due_date?: string | null;
  priority?: string;
}

interface EdgeFunctionResponse {
  tasks?: EdgeFunctionTask[];
  remaining?: number;
}

function normalizePriority(p: unknown): Priority {
  if (typeof p === "string" && VALID_PRIORITIES.includes(p as Priority)) {
    return p as Priority;
  }
  return "none";
}

function normalizeTask(raw: EdgeFunctionTask): AiGeneratedTask {
  const title =
    typeof raw?.title === "string" && raw.title.trim()
      ? raw.title.trim()
      : "Untitled task";
  return {
    title,
    description: typeof raw?.description === "string" ? raw.description : null,
    due_date: typeof raw?.due_date === "string" ? raw.due_date : null,
    priority: normalizePriority(raw?.priority),
  };
}

/** Convert relative due_date (e.g. "tomorrow") to YYYY-MM-DD for DB. */
function normalizeDueDate(task: AiGeneratedTask): AiGeneratedTask {
  const d = task.due_date;
  if (!d || typeof d !== "string" || /^\d{4}-\d{2}-\d{2}$/.test(d.trim())) {
    return task;
  }
  const lower = d.trim().toLowerCase();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let date: Date | null = null;
  if (lower === "today") {
    date = today;
  } else if (lower === "tomorrow") {
    date = new Date(today);
    date.setDate(date.getDate() + 1);
  } else if (lower === "yesterday") {
    date = new Date(today);
    date.setDate(date.getDate() - 1);
  }
  if (!date) return task;
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return { ...task, due_date: `${y}-${m}-${day}` };
}

export function useAiGenerateTasks() {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reset = useCallback(() => {
    setError(null);
  }, []);

  const generateTasksAsync = useCallback(
    async (
      prompt: string,
      listId?: string | null,
    ): Promise<{ tasks: AiGeneratedTask[]; remaining: number | null }> => {
      setIsPending(true);
      setError(null);
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        const body: { prompt: string; list_id?: string | null } = {
          prompt: prompt.trim().slice(0, MAX_PROMPT_LENGTH),
        };
        if (listId != null && listId !== "") {
          body.list_id = listId;
        }

        const { data, error: fnError } = await supabase.functions.invoke(
          "ai-generate-tasks",
          {
            body,
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${session?.access_token}`,
            },
          },
        );

        if (fnError) {
          // Prefer error message from edge function response body (e.g. 429 daily limit, 502 AI error)
          const bodyError =
            data &&
            typeof data === "object" &&
            "error" in data &&
            typeof (data as { error?: unknown }).error === "string"
              ? (data as { error: string }).error
              : null;
          const message =
            bodyError ??
            fnError.message ??
            "AI task generation failed. Check your connection or try again later.";
          setError(message);
          throw new Error(message);
        }

        // Edge may return { tasks, remaining } or { text: "<json string>" } (e.g. Groq wrapper)
        let parsed: EdgeFunctionResponse = (data ?? {}) as EdgeFunctionResponse;
        if (
          parsed &&
          typeof parsed === "object" &&
          "text" in parsed &&
          typeof (parsed as { text?: unknown }).text === "string"
        ) {
          try {
            parsed = JSON.parse((parsed as { text: string }).text) as EdgeFunctionResponse;
          } catch {
            parsed = { tasks: [] };
          }
        }

        const rawTasks = Array.isArray(parsed.tasks) ? parsed.tasks : [];
        const tasks = rawTasks.map(normalizeTask).map(normalizeDueDate);
        const remaining =
          typeof parsed.remaining === "number" ? parsed.remaining : null;

        return { tasks, remaining };
      } catch (e) {
        if (e instanceof Error) {
          setError(e.message);
        }
        throw e;
      } finally {
        setIsPending(false);
      }
    },
    [],
  );

  return {
    generateTasksAsync,
    isPending,
    error,
    reset,
  };
}
