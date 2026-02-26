-- Add penalty columns to tasks (optional type only; completed_at when user performed it; proof of work later)
ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS penalty_type text,
  ADD COLUMN IF NOT EXISTS penalty_completed_at timestamptz;

ALTER TABLE public.tasks
  DROP CONSTRAINT IF EXISTS tasks_penalty_type_check;

ALTER TABLE public.tasks
  ADD CONSTRAINT tasks_penalty_type_check
  CHECK (penalty_type IS NULL OR penalty_type IN ('push_ups', 'squats', 'plank_sec', 'burpees', 'custom'));
