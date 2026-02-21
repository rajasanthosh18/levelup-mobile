import { useAuthContext } from '@/hooks/use-auth-context';
import { supabase } from '@/lib/supabase';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';

export default function HomeScreen() {
  const { session } = useAuthContext();

  const signOut = async () => {
    await supabase.auth.signOut();
    router.replace('/login');
  };

  return (
    <ThemedView style={styles.container}>
      <ThemedView style={styles.content}>
        <ThemedText type="title">Welcome back</ThemedText>
        <ThemedText style={styles.email}>
          {session?.user?.email ?? 'Signed in'}
        </ThemedText>
        <Pressable style={styles.signOutButton} onPress={signOut}>
          <ThemedText style={styles.signOutText}>Sign out</ThemedText>
        </Pressable>
      </ThemedView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 24,
    gap: 8,
  },
  email: {
    opacity: 0.8,
    marginBottom: 24,
  },
  signOutButton: {
    alignSelf: 'flex-start',
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  signOutText: {
    fontSize: 16,
    color: '#0a7ea4',
  },
});
