import GoogleSignInButton from '@/components/google-sign-in-button';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, Text, StyleSheet, Platform } from 'react-native';

const APP_ICON = require('@/assets/images/icon.png');

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme() ?? 'dark';

  const isDark = colorScheme === 'dark';
  const backgroundColor = isDark ? '#0f172a' : Colors.light.background;
  const titleColor = isDark ? '#f8fafc' : Colors.light.text;
  const taglineColor = isDark ? 'rgba(248,250,252,0.75)' : 'rgba(17,24,28,0.75)';
  const termsColor = isDark ? 'rgba(248,250,252,0.5)' : 'rgba(17,24,28,0.5)';

  return (
    <View
      style={[
        styles.container,
        { backgroundColor, paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 24) },
      ]}
      accessibilityLabel="Level Up sign in"
      accessibilityRole="none"
    >
      <View style={styles.content}>
        <View style={styles.hero}>
          <View style={[styles.logoBadge, !isDark && styles.logoBadgeLight]}>
            <Image source={APP_ICON} style={styles.logoImage} />
          </View>
          <Text
            style={[styles.title, { color: titleColor }]}
            accessibilityRole="header"
            accessibilityLabel="Level Up"
          >
            Level Up
          </Text>
          <Text style={[styles.tagline, { color: taglineColor }]}>
            Habits with accountability.{'\n'}Miss a task? Your body pays—then you get stronger.
          </Text>
        </View>

        <View style={styles.actions}>
          <GoogleSignInButton />
          <Text style={[styles.terms, { color: termsColor }]}>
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
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 28,
    paddingVertical: 40,
    maxWidth: 400,
    width: '100%',
    alignSelf: 'center',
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
  logoBadgeLight: {
    backgroundColor: 'rgba(0,0,0,0.06)',
  },
  logoImage: {
    width: 64,
    height: 64,
  },
  title: {
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginBottom: 12,
  },
  tagline: {
    fontSize: 17,
    lineHeight: 26,
    textAlign: 'center',
    maxWidth: 320,
  },
  actions: {
    alignItems: 'center',
    gap: 20,
    marginTop: 28,
  },
  terms: {
    fontSize: 12,
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 18,
  },
});
