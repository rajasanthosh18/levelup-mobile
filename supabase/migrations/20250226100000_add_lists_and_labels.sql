-- Lists: user-owned task groups (e.g. "Work", "Personal")
CREATE TABLE IF NOT EXISTS public.lists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  color text NOT NULL DEFAULT '#a78bfa',
  icon text NOT NULL DEFAULT 'list',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now() NOT NULL
);

ALTER TABLE public.lists ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own lists" ON public.lists;
CREATE POLICY "Users can manage own lists" ON public.lists
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Labels: cross-cutting tags (many-to-many with tasks)
CREATE TABLE IF NOT EXISTS public.labels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  color text NOT NULL DEFAULT '#9BA1A6',
  created_at timestamptz DEFAULT now() NOT NULL
);

ALTER TABLE public.labels ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own labels" ON public.labels;
CREATE POLICY "Users can manage own labels" ON public.labels
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Junction: task_labels (task_id, label_id)
CREATE TABLE IF NOT EXISTS public.task_labels (
  task_id uuid NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  label_id uuid NOT NULL REFERENCES public.labels(id) ON DELETE CASCADE,
  PRIMARY KEY (task_id, label_id)
);

ALTER TABLE public.task_labels ENABLE ROW LEVEL SECURITY;

-- Users can manage task_labels only for their own tasks
DROP POLICY IF EXISTS "Users can manage task_labels for own tasks" ON public.task_labels;
CREATE POLICY "Users can manage task_labels for own tasks" ON public.task_labels
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.tasks t
      WHERE t.id = task_labels.task_id AND t.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.tasks t
      WHERE t.id = task_labels.task_id AND t.user_id = auth.uid()
    )
  );

-- Tasks: add optional list reference (NULL = Inbox)
ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS list_id uuid REFERENCES public.lists(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS tasks_list_id_idx ON public.tasks (list_id);
