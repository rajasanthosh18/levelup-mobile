import { createSessionFromUrl } from '@/lib/auth-callback';
import { router } from 'expo-router';
import * as Linking from 'expo-linking';
import { useEffect } from 'react';

/**
 * Handles OAuth redirect when app is opened via deep link (e.g. after being closed).
 */
export function AuthDeepLinkHandler() {
  const url = Linking.useURL();

  useEffect(() => {
    if (!url || !url.includes('access_token')) return;

    createSessionFromUrl(url).then((ok) => {
      if (ok) router.replace('/(tabs)');
    });
  }, [url]);

  return null;
}
