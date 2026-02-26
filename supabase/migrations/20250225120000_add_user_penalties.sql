-- User-defined penalties (e.g. "20 jumping jacks")
CREATE TABLE IF NOT EXISTS public.user_penalties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- RLS for user_penalties
ALTER TABLE public.user_penalties ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own user_penalties" ON public.user_penalties;
CREATE POLICY "Users can read own user_penalties" ON public.user_penalties
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own user_penalties" ON public.user_penalties;
CREATE POLICY "Users can insert own user_penalties" ON public.user_penalties
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own user_penalties" ON public.user_penalties;
CREATE POLICY "Users can update own user_penalties" ON public.user_penalties
  FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own user_penalties" ON public.user_penalties;
CREATE POLICY "Users can delete own user_penalties" ON public.user_penalties
  FOR DELETE USING (auth.uid() = user_id);

-- Link tasks to optional user penalty (when penalty_type = 'custom')
ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS penalty_id uuid REFERENCES public.user_penalties(id) ON DELETE SET NULL;
