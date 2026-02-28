import { useAuthContext } from '@/hooks/use-auth-context';
import { createSessionFromUrl } from '@/lib/auth-callback';
import { supabase } from '@/lib/supabase';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { makeRedirectUri } from 'expo-auth-session';
import * as Haptics from 'expo-haptics';
import * as WebBrowser from 'expo-web-browser';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

// Required for web OAuth redirect
WebBrowser.maybeCompleteAuthSession();

function getWebOrigin(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return 'http://localhost:8081';
}

// Avoid requiring google-g.png so it is not bundled (fixes AAPT2 compile error on Android release).
// The button uses the text "G" fallback for the icon.

export default function GoogleSignInButton() {
  const { session } = useAuthContext();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [navigateWhenSessionReady, setNavigateWhenSessionReady] = useState(false);
  const colorScheme = useColorScheme() ?? 'light';

  useEffect(() => {
    if (session != null && navigateWhenSessionReady) {
      router.replace('/(app)/(tabs)' as Parameters<typeof router.replace>[0]);
      setNavigateWhenSessionReady(false);
    }
  }, [session, navigateWhenSessionReady]);

  const handlePress = async () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setLoading(true);
    setError(null);
    try {
      // On web, use current origin so redirect comes back to this tab (no localhost:3000).
      // On native, use custom scheme so the app opens with the OAuth result.
      const redirectTo =
        Platform.OS === 'web'
          ? `${getWebOrigin()}/auth/callback`
          : makeRedirectUri({
              scheme: 'levelupmobile',
              path: 'auth/callback',
            });

      const { data, error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: true,
        },
      });

      if (oauthError) {
        setError(oauthError.message);
        return;
      }
      if (!data?.url) {
        setError('Could not open sign-in');
        return;
      }

      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);

      if (result.type === 'success' && result.url) {
        const ok = await createSessionFromUrl(result.url);
        if (ok) setNavigateWhenSessionReady(true);
      } else if (result.type === 'cancel') {
        // User closed the browser; do not show an error
      } else {
        setError('Sign-in was cancelled or failed');
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Sign-in failed';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const buttonBorderColor =
    colorScheme === 'light' ? '#e2e8f0' : 'rgba(255,255,255,0.2)';

  return (
    <View style={styles.wrapper}>
      <Pressable
        style={({ pressed }) => [
          styles.button,
          { borderColor: buttonBorderColor },
          pressed && styles.buttonPressed,
          loading && styles.buttonDisabled,
        ]}
        onPress={handlePress}
        disabled={loading}
        accessibilityLabel="Continue with Google"
        accessibilityRole="button"
        accessibilityState={{ busy: loading }}
      >
        {loading ? (
          <ActivityIndicator color="#1a1a1a" />
        ) : (
          <View style={styles.buttonContent}>
            <GoogleIcon />
            <Text style={styles.buttonText} allowFontScaling={true}>
              Continue with Google
            </Text>
          </View>
        )}
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

function GoogleIcon() {
  return (
    <View style={styles.icon}>
      <Text style={styles.g}>G</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  button: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    paddingVertical: 20,
    paddingHorizontal: 28,
    borderRadius: 12,
    borderWidth: 1.5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  buttonPressed: {
    opacity: 0.9,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: '#000000',
    minWidth: 200,
  },
  icon: {
    width: 28,
    height: 28,
    borderRadius: 4,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  g: {
    fontSize: 18,
    fontWeight: '700',
    color: '#4285F4',
  },
  error: {
    marginTop: 12,
    fontSize: 14,
    color: '#f87171',
    textAlign: 'center',
  },
});
