import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { useAuthContext } from '@/hooks/use-auth-context';
import { profileQueryKey } from '@/hooks/use-profile';
import { recordStreakActivity } from '@/lib/record-streak';

/**
 * Records daily streak activity when the user has a session and the app is
 * opened or returns to foreground. Renders nothing. Mount only when user is
 * logged in (e.g. inside protected layout).
 */
export function StreakRecorder() {
  const { session } = useAuthContext();
  const queryClient = useQueryClient();
  const userId = session?.user?.id;
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  useEffect(() => {
    if (!userId) return;

    const run = async () => {
      const { error } = await recordStreakActivity();
      if (error) {
        console.warn('[StreakRecorder] record_streak_activity failed:', error);
        return;
      }
      queryClient.invalidateQueries({ queryKey: profileQueryKey(userId) });
    };

    run();
  }, [userId, queryClient]);

  useEffect(() => {
    if (!userId) return;

    const subscription = AppState.addEventListener('change', (nextState) => {
      const wasBackground = appStateRef.current.match(/inactive|background/);
      appStateRef.current = nextState;
      if (wasBackground && nextState === 'active') {
        recordStreakActivity().then(({ error }) => {
          if (!error) {
            queryClient.invalidateQueries({ queryKey: profileQueryKey(userId) });
          }
        });
      }
    });

    return () => subscription.remove();
  }, [userId, queryClient]);

  return null;
}
