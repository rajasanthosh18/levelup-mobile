import { useAuthContext } from '@/hooks/use-auth-context';
import { createSessionFromUrl } from '@/lib/auth-callback';
import { router } from 'expo-router';
import * as Linking from 'expo-linking';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from 'react-native';

/**
 * OAuth callback: Supabase redirects here with tokens (hash on web, query/hash on native deep link).
 * Uses Linking.useURL() on native so we get the full deep link URL including fragment.
 */
export default function AuthCallbackScreen() {
  const { session } = useAuthContext();
  const linkingUrl = Linking.useURL();
  const [status, setStatus] = useState<'loading' | 'done' | 'error'>('loading');
  const [navigateWhenSessionReady, setNavigateWhenSessionReady] = useState(false);
  const hasRunRef = useRef(false);

  useEffect(() => {
    let errorTimeoutId: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    const tryProcessUrl = async (url: string | null) => {
      if (!url || (!url.includes('access_token') && !url.includes('error'))) return null;
      if (cancelled || hasRunRef.current) return null;
      hasRunRef.current = true;
      const ok = await createSessionFromUrl(url);
      if (cancelled) return;
      setStatus(ok ? 'done' : 'error');
      if (ok) setNavigateWhenSessionReady(true);
      return ok;
    };

    const run = async () => {
      // 1) useURL() - may be set when app opened from background or after initial render
      let fullUrl: string | null = null;
      if (linkingUrl && (linkingUrl.includes('access_token') || linkingUrl.includes('error'))) {
        fullUrl = linkingUrl;
      }
      // 2) getInitialURL() - needed on cold start when useURL() is still null
      if (!fullUrl) {
        try {
          const initial = await Linking.getInitialURL();
          if (initial && (initial.includes('access_token') || initial.includes('error'))) fullUrl = initial;
        } catch {
          // ignore
        }
      }
      // 3) window.location (web)
      if (!fullUrl && typeof window !== 'undefined' && window.location?.href) {
        const href = window.location.href;
        if (href.includes('access_token') || href.includes('error')) fullUrl = href;
      }

      if (fullUrl) {
        await tryProcessUrl(fullUrl);
        return;
      }

      // No URL with tokens yet; delay error so AuthDeepLinkHandler can process first (avoids "Sign-in failed" flash)
      errorTimeoutId = setTimeout(() => {
        if (hasRunRef.current) return;
        hasRunRef.current = true;
        setStatus('error');
      }, 1000);
    };

    run();

    return () => {
      cancelled = true;
      if (errorTimeoutId != null) clearTimeout(errorTimeoutId);
    };
  }, [linkingUrl]);

  useEffect(() => {
    if (session != null && navigateWhenSessionReady) {
      router.replace('/(tabs)');
      setNavigateWhenSessionReady(false);
    }
  }, [session, navigateWhenSessionReady]);

  // If we showed error but session is now set (e.g. setSession succeeded, profile upsert failed), redirect instead
  useEffect(() => {
    if (status === 'error' && session != null) {
      router.replace('/(tabs)');
    }
  }, [status, session]);

  if (status === 'loading') {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0f172a' }}>
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }

  if (status === 'error' && session == null) {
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

  if (status === 'error' && session != null) {
    // Session was set (e.g. profile upsert failed); redirect is in progress, show loading
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0f172a' }}>
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0f172a' }}>
      <ActivityIndicator size="large" color="#fff" />
    </View>
  );
}
