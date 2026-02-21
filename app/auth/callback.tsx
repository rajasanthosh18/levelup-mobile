import { createSessionFromUrl } from '@/lib/auth-callback';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

/**
 * Web OAuth callback: Supabase redirects here with tokens in the URL hash.
 * Process the hash and send the user to the app.
 */
export default function AuthCallbackScreen() {
  const [status, setStatus] = useState<'loading' | 'done' | 'error'>('loading');

  useEffect(() => {
    const run = async () => {
      if (typeof window === 'undefined') return;
      const fullUrl = window.location.href;
      const hasTokens = fullUrl.includes('access_token') || fullUrl.includes('error');
      if (!hasTokens) {
        setStatus('error');
        return;
      }
      const ok = await createSessionFromUrl(fullUrl);
      setStatus(ok ? 'done' : 'error');
      if (ok) {
        router.replace('/(tabs)');
      }
    };
    run();
  }, []);

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0f172a' }}>
      <ActivityIndicator size="large" color="#fff" />
    </View>
  );
}
