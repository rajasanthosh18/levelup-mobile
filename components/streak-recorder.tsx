import { ThemedText } from '@/components/themed-text';
import { useAuthContext } from '@/hooks/use-auth-context';
import { profileKeys } from '@/lib/query-keys';
import { recordStreakActivity } from '@/lib/record-streak';
import { useQueryClient } from '@tanstack/react-query';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  type AppStateStatus,
  Modal,
  Pressable,
  StyleSheet,
} from 'react-native';

type StreakUpdate = { oldStreak: number; newStreak: number };

/**
 * Records daily streak activity when the user has a session and the app is
 * opened or returns to foreground. When the streak actually changes, shows a
 * reveal modal (e.g. "2 days → 3 days") so the user sees their progress.
 */
export function StreakRecorder() {
  const { session } = useAuthContext();
  const queryClient = useQueryClient();
  const userId = session?.user?.id;
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);
  const [streakUpdate, setStreakUpdate] = useState<StreakUpdate | null>(null);

  const runAndMaybeReveal = useCallback(async () => {
    if (!userId) return;
    const { error, oldStreak, newStreak } = await recordStreakActivity();
    if (error) {
      console.warn('[StreakRecorder] record_streak_activity failed:', error);
      // Still refetch so UI shows latest from DB (e.g. if updated on another device)
      queryClient.invalidateQueries({ queryKey: profileKeys.all(userId) });
      return;
    }
    queryClient.invalidateQueries({ queryKey: profileKeys.all(userId) });
    if (newStreak !== oldStreak) {
      setStreakUpdate({ oldStreak, newStreak });
    }
  }, [userId, queryClient]);

  useEffect(() => {
    if (!userId) return;
    runAndMaybeReveal();
  }, [userId, runAndMaybeReveal]);

  useEffect(() => {
    if (!userId) return;

    const subscription = AppState.addEventListener('change', (nextState) => {
      const wasBackground = appStateRef.current.match(/inactive|background/);
      appStateRef.current = nextState;
      if (wasBackground && nextState === 'active') {
        runAndMaybeReveal();
      }
    });

    return () => subscription.remove();
  }, [userId, runAndMaybeReveal]);

  const dismiss = useCallback(() => setStreakUpdate(null), []);

  if (streakUpdate === null) {
    return null;
  }

  const { oldStreak, newStreak } = streakUpdate;
  const isIncrement = oldStreak >= 1 && newStreak > oldStreak;
  const isReset = oldStreak > 1 && newStreak === 1;
  const isFirstStreak = oldStreak === 0 && newStreak === 1;

  let iconName: 'whatshot' | 'loop' = 'whatshot';
  let title = `Day ${newStreak} Streak!`;
  let subtext = '';

  if (isReset) {
    iconName = 'loop';
    title = 'Streak Reset';
    subtext = `You were on a ${oldStreak}-day streak. Start fresh — Day 1!`;
  } else if (isFirstStreak) {
    subtext = "You've started your streak. Come back tomorrow!";
  } else if (isIncrement) {
    subtext = `Up from ${oldStreak} days yesterday. Keep it up!`;
  }

  const iconColor = isReset ? '#94a3b8' : '#f59e0b';

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={dismiss}>
      <Pressable style={styles.overlay} onPress={dismiss}>
        <Pressable style={styles.box} onPress={(e) => e.stopPropagation()}>
          <MaterialIcons name={iconName} size={56} color={iconColor} />
          <ThemedText style={styles.streakNumber}>{newStreak}</ThemedText>
          <ThemedText style={styles.title}>{title}</ThemedText>
          {subtext ? (
            <ThemedText style={styles.subtext}>{subtext}</ThemedText>
          ) : null}
          <Pressable
            style={styles.button}
            onPress={dismiss}
            accessibilityRole="button"
            accessibilityLabel={"Let's go!"}>
            <ThemedText style={styles.buttonText}>{'Let\'s go!'}</ThemedText>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  box: {
    backgroundColor: '#1f2937',
    borderRadius: 20,
    padding: 28,
    alignItems: 'center',
    gap: 12,
    minWidth: 260,
    maxWidth: 320,
  },
  streakNumber: {
    fontSize: 48,
    fontWeight: '700',
    color: '#ECEDEE',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#ECEDEE',
    textAlign: 'center',
  },
  subtext: {
    fontSize: 15,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 8,
  },
  button: {
    backgroundColor: '#a78bfa',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 12,
    marginTop: 8,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});
