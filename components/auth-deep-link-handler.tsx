import { useAuthContext } from '@/hooks/use-auth-context';
import { createSessionFromUrl } from '@/lib/auth-callback';
import { showErrorToast } from '@/lib/toast';
import { router } from 'expo-router';
import * as Linking from 'expo-linking';
import { useEffect, useRef, useState } from 'react';

/**
 * Handles OAuth redirect when app is opened via deep link (e.g. after being closed).
 */
export function AuthDeepLinkHandler() {
  const url = Linking.useURL();
  const { session } = useAuthContext();
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const [navigateWhenSessionReady, setNavigateWhenSessionReady] = useState(false);

  useEffect(() => {
    if (!url || !url.includes('access_token')) return;

    let errorTimeoutId: ReturnType<typeof setTimeout> | null = null;

    createSessionFromUrl(url).then((ok) => {
      if (ok) {
        setNavigateWhenSessionReady(true);
      } else {
        // Session may still be set (e.g. profile upsert failed); only show error if still logged out after a short delay
        errorTimeoutId = setTimeout(() => {
          if (sessionRef.current == null) {
            showErrorToast('Could not complete sign-in. Try again.');
          }
        }, 500);
      }
    });

    return () => {
      if (errorTimeoutId != null) clearTimeout(errorTimeoutId);
    };
  }, [url]);

  useEffect(() => {
    if (session != null && navigateWhenSessionReady) {
      router.replace('/(tabs)');
      setNavigateWhenSessionReady(false);
    }
  }, [session, navigateWhenSessionReady]);

  return null;
}
