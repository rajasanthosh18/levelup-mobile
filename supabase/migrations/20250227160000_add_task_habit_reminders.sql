-- Add reminder fields for tasks and habits

ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS remind_at timestamptz,
  ADD COLUMN IF NOT EXISTS reminder_notification_id text;

ALTER TABLE public.habits
  ADD COLUMN IF NOT EXISTS remind_at timestamptz,
  ADD COLUMN IF NOT EXISTS reminder_notification_id text;

