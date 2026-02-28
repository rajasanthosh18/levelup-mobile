import { useAuthContext } from '@/hooks/use-auth-context';
import { useRouter, useSegments } from 'expo-router';
import { useEffect } from 'react';

/**
 * When the user is not signed in, redirects to the sign-in page unless they are
 * already on an auth route (login) or the OAuth callback.
 */
export function AuthRedirectGuard() {
  const { isLoggedIn, isLoading } = useAuthContext();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading || isLoggedIn) return;

    const first = segments[0];
    const isAuthRoute = first === '(auth)';
    const isOAuthCallback = first === 'auth' && segments[1] === 'callback';
    if (isAuthRoute || isOAuthCallback) return;

    router.replace('/(auth)/login');
  }, [isLoading, isLoggedIn, segments, router]);

  return null;
}
