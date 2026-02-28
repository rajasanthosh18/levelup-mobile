import { supabase } from '@/lib/supabase';
import { profileKeys } from '@/lib/query-keys';
import type { Database } from '@/types/supabase';
import { useQuery } from '@tanstack/react-query';

type ProfileRow = Database['public']['Tables']['profiles']['Row'];

async function fetchProfile(userId: string | undefined): Promise<ProfileRow | null> {
  if (!userId) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export function useProfile(userId: string | undefined) {
  const {
    data: profile = null,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: profileKeys.all(userId),
    queryFn: () => fetchProfile(userId),
    enabled: !!userId,
  });

  return {
    profile,
    isLoading,
    error: queryError ? queryError.message : null,
    refetch,
    currentStreak: profile?.current_streak ?? 0,
    longestStreak: profile?.longest_streak ?? 0,
    lastActiveDate: profile?.last_active_date ?? null,
  };
}
