import GoogleSignInButton from '@/components/google-sign-in-button';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, Text, StyleSheet, Platform } from 'react-native';

export default function LoginScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={styles.content}>
        <View style={styles.hero}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoEmoji}>⬆️</Text>
          </View>
          <Text style={styles.title}>Level Up</Text>
          <Text style={styles.tagline}>
            Habits with accountability.{'\n'}Miss a task? Your body pays—then you get stronger.
          </Text>
        </View>

        <View style={styles.actions}>
          <GoogleSignInButton />
          <Text style={styles.terms}>
            By continuing, you agree to use your Google account to sign in. We only use it to identify you.
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 28,
    paddingVertical: 40,
  },
  hero: {
    alignItems: 'center',
    paddingTop: Platform.OS === 'web' ? 48 : 24,
  },
  logoBadge: {
    width: 88,
    height: 88,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  logoEmoji: {
    fontSize: 44,
  },
  title: {
    fontSize: 36,
    fontWeight: '800',
    color: '#f8fafc',
    letterSpacing: -0.5,
    marginBottom: 12,
  },
  tagline: {
    fontSize: 17,
    lineHeight: 26,
    color: 'rgba(248,250,252,0.75)',
    textAlign: 'center',
    maxWidth: 320,
  },
  actions: {
    alignItems: 'center',
    gap: 20,
  },
  terms: {
    fontSize: 12,
    color: 'rgba(248,250,252,0.5)',
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 18,
  },
});
