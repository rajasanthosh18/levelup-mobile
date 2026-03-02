import { supabase } from '@/lib/supabase';

/**
 * Records that the current user was active today (UTC).
 * Idempotent: safe to call on every app open or foreground; at most one streak update per day.
 * Uses auth.uid() server-side; no userId argument.
 * Returns old and new streak counts so the UI can show a reveal modal when the streak changed.
 */
export async function recordStreakActivity(): Promise<{
  error: string | null;
  oldStreak: number;
  newStreak: number;
}> {
  const { data: before, error: fetchError } = await supabase
    .from('profiles')
    .select('current_streak')
    .maybeSingle();

  if (fetchError) {
    return { error: fetchError.message, oldStreak: 0, newStreak: 0 };
  }

  const oldStreak = (before?.current_streak ?? 0) as number;

  const { error } = await supabase.rpc('record_streak_activity');
  if (error) {
    return { error: error.message, oldStreak, newStreak: oldStreak };
  }

  const { data: after, error: afterError } = await supabase
    .from('profiles')
    .select('current_streak')
    .maybeSingle();

  if (afterError) {
    return { error: afterError.message, oldStreak, newStreak: oldStreak };
  }

  const newStreak = (after?.current_streak ?? oldStreak) as number;

  return { error: null, oldStreak, newStreak };
}
