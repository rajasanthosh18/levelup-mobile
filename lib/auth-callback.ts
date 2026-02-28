import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

/**
 * Upserts the profiles row from the current session (e.g. after OAuth or when profile is missing).
 * Google OAuth provides full_name, name, picture, avatar_url in user_metadata.
 */
export async function upsertProfileFromSession(session: Session): Promise<{ error: boolean }> {
  const user = session?.user;
  if (!user) return { error: true };
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const { error: profileError } = await supabase.from('profiles').upsert(
    {
      id: user.id,
      email: user.email ?? null,
      full_name: (meta.full_name as string) ?? (meta.name as string) ?? null,
      avatar_url: (meta.avatar_url as string) ?? (meta.picture as string) ?? null,
    },
    { onConflict: 'id' }
  );
  return { error: !!profileError };
}

/**
 * Parses OAuth redirect URL (hash or query) and sets the Supabase session.
 * Used after Google sign-in redirect and when app is opened via deep link.
 */
export async function createSessionFromUrl(url: string): Promise<boolean> {
  try {
    const parsed = new URL(url);
    const params =
      parsed.hash?.replace(/^#/, '') || parsed.search?.replace(/^\?/, '') || '';
    const searchParams = new URLSearchParams(params);
    const access_token = searchParams.get('access_token');
    const refresh_token = searchParams.get('refresh_token');

    if (!access_token) return false;

    const { error } = await supabase.auth.setSession({
      access_token,
      refresh_token: refresh_token ?? undefined,
    });
    if (error) return false;

    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session?.user) {
      const { error: profileError } = await upsertProfileFromSession(session);
      if (profileError) return false;
    }
    return true;
  } catch {
    return false;
  }
}
