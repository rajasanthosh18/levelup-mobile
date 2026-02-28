import { useAuthContext } from '@/hooks/use-auth-context';
import { createSessionFromUrl } from '@/lib/auth-callback';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from 'react-native';

/**
 * Web OAuth callback: Supabase redirects here with tokens in the URL hash.
 * Process the hash and send the user to the app.
 */
export default function AuthCallbackScreen() {
  const { session } = useAuthContext();
  const [status, setStatus] = useState<'loading' | 'done' | 'error'>('loading');
  const [navigateWhenSessionReady, setNavigateWhenSessionReady] = useState(false);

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
      if (ok) setNavigateWhenSessionReady(true);
    };
    run();
  }, []);

  useEffect(() => {
    if (session != null && navigateWhenSessionReady) {
      router.replace('/(app)/(tabs)' as Parameters<typeof router.replace>[0]);
      setNavigateWhenSessionReady(false);
    }
  }, [session, navigateWhenSessionReady]);

  if (status === 'loading') {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0f172a' }}>
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }

  if (status === 'error') {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0f172a', padding: 24 }}>
        <Text style={{ color: '#f1f5f9', fontSize: 18, marginBottom: 24, textAlign: 'center' }}>
          Sign-in failed
        </Text>
        <Pressable
          onPress={() => router.replace('/(auth)/login')}
          style={({ pressed }) => ({
            backgroundColor: pressed ? '#334155' : '#475569',
            paddingHorizontal: 20,
            paddingVertical: 12,
            borderRadius: 8,
          })}
        >
          <Text style={{ color: '#f1f5f9', fontSize: 16, fontWeight: '600' }}>
            Back to login
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0f172a' }}>
      <ActivityIndicator size="large" color="#fff" />
    </View>
  );
}
