-- Streak columns on profiles: last day (UTC) user was active, current and longest streak
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS last_active_date date,
  ADD COLUMN IF NOT EXISTS current_streak int NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS longest_streak int NOT NULL DEFAULT 0;

-- Idempotent RPC: record that the current user was active today (UTC).
-- If last_active_date = today → no op. If yesterday → increment. Else → reset to 1.
CREATE OR REPLACE FUNCTION public.record_streak_activity()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid;
  today_utc date;
  last_date date;
  cur_streak int;
  long_streak int;
  new_streak int;
BEGIN
  uid := auth.uid();
  IF uid IS NULL THEN
    RETURN;
  END IF;

  today_utc := (current_timestamp AT TIME ZONE 'UTC')::date;

  SELECT last_active_date, current_streak, longest_streak
  INTO last_date, cur_streak, long_streak
  FROM public.profiles
  WHERE id = uid
  FOR UPDATE;

  IF NOT FOUND THEN
    -- No profile row (shouldn't happen with trigger); upsert streak for today
    INSERT INTO public.profiles (id, last_active_date, current_streak, longest_streak)
    VALUES (uid, today_utc, 1, 1)
    ON CONFLICT (id) DO UPDATE SET
      last_active_date = today_utc,
      current_streak = 1,
      longest_streak = greatest(public.profiles.longest_streak, 1);
    RETURN;
  END IF;

  -- Already recorded activity today (UTC): no op (when last_date is NULL we fall through and set streak to 1)
  IF last_date = today_utc THEN
    RETURN;
  END IF;

  -- Consecutive day: increment; first time (NULL) or gap: set to 1
  IF last_date = today_utc - 1 THEN
    new_streak := cur_streak + 1;
  ELSE
    new_streak := 1;
  END IF;

  UPDATE public.profiles
  SET
    last_active_date = today_utc,
    current_streak = new_streak,
    longest_streak = greatest(longest_streak, new_streak)
  WHERE id = uid;
END;
$$;

-- Allow authenticated users to call this function via the PostgREST API
GRANT EXECUTE ON FUNCTION public.record_streak_activity() TO authenticated;
