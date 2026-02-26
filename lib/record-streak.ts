import { supabase } from '@/lib/supabase';

/**
 * Records that the current user was active today (UTC).
 * Idempotent: safe to call on every app open or foreground; at most one streak update per day.
 * Uses auth.uid() server-side; no userId argument.
 */
export async function recordStreakActivity(): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc('record_streak_activity');
  if (error) return { error: error.message };
  return { error: null };
}
