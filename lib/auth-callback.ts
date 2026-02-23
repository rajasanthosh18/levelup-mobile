import { supabase } from '@/lib/supabase';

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
      const { id, email } = session.user;
      const meta = session.user.user_metadata ?? {};
      await supabase.from('profiles').upsert(
        {
          id,
          email: email ?? null,
          full_name: meta.full_name ?? meta.name ?? null,
          avatar_url: meta.avatar_url ?? null,
        },
        { onConflict: 'id' }
      );
    }
    return true;
  } catch {
    return false;
  }
}
