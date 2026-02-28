import { useAuthContext } from '@/hooks/use-auth-context';
import { createSessionFromUrl } from '@/lib/auth-callback';
import { router } from 'expo-router';
import * as Linking from 'expo-linking';
import { useEffect, useState } from 'react';
import { showErrorToast } from '@/lib/toast';

/**
 * Handles OAuth redirect when app is opened via deep link (e.g. after being closed).
 */
export function AuthDeepLinkHandler() {
  const url = Linking.useURL();
  const { session } = useAuthContext();
  const [navigateWhenSessionReady, setNavigateWhenSessionReady] = useState(false);

  useEffect(() => {
    if (!url || !url.includes('access_token')) return;

    createSessionFromUrl(url).then((ok) => {
      if (ok) {
        setNavigateWhenSessionReady(true);
      } else {
        showErrorToast('Could not complete sign-in. Try again.');
      }
    });
  }, [url]);

  useEffect(() => {
    if (session != null && navigateWhenSessionReady) {
      router.replace('/(app)/(tabs)' as Parameters<typeof router.replace>[0]);
      setNavigateWhenSessionReady(false);
    }
  }, [session, navigateWhenSessionReady]);

  return null;
}
