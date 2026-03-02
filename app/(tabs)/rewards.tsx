import { ScreenLayout } from '@/components/screen-layout';
import { ThemedText } from '@/components/themed-text';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useProfile } from '@/hooks/use-profile';
import { upsertProfileFromSession } from '@/lib/auth-callback';
import { profileKeys } from '@/lib/query-keys';
import { recordStreakActivity } from '@/lib/record-streak';
import { supabase } from '@/lib/supabase';
import { useQueryClient } from '@tanstack/react-query';
import { useFocusEffect } from '@react-navigation/native';
import { Image } from 'expo-image';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  View,
} from 'react-native';

function getDisplayName(
  profile: { full_name?: string | null } | null,
  session: ReturnType<typeof useAuthContext>['session']
): string {
  if (profile?.full_name) return profile.full_name;
  const meta = session?.user?.user_metadata as Record<string, unknown> | undefined;
  return (meta?.full_name as string) ?? (meta?.name as string) ?? session?.user?.email ?? 'User';
}

function getAvatarUrl(
  profile: { avatar_url?: string | null } | null,
  session: ReturnType<typeof useAuthContext>['session']
): string | null {
  if (profile?.avatar_url) return profile.avatar_url;
  const meta = session?.user?.user_metadata as Record<string, unknown> | undefined;
  return (meta?.avatar_url as string) ?? (meta?.picture as string) ?? null;
}

export default function RewardsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { session } = useAuthContext();
  const userId = session?.user?.id;
  const { profile, currentStreak, longestStreak, isLoading, refetch } = useProfile(userId);
  const [loggingOut, setLoggingOut] = useState(false);
  const ensuredProfileRef = useRef(false);

  const displayName = getDisplayName(profile, session);
  const email = profile?.email ?? session?.user?.email ?? '';
  const avatarUrl = getAvatarUrl(profile, session);

  // If profile row is missing but we have a session (e.g. legacy sign-in), create it once
  useEffect(() => {
    if (!session?.user || profile !== null || isLoading || ensuredProfileRef.current) return;
    ensuredProfileRef.current = true;
    upsertProfileFromSession(session).then(({ error }) => {
      if (!error) refetch();
    });
  }, [session, profile, isLoading, refetch]);

  // Fallback: record streak when user views profile so we don't miss updates (e.g. if StreakRecorder ran before session was ready)
  useFocusEffect(
    useCallback(() => {
      if (!userId) return;
      recordStreakActivity().then(({ error }) => {
        if (!error) queryClient.invalidateQueries({ queryKey: profileKeys.all(userId) });
      });
    }, [userId, queryClient])
  );

  const handleLogout = useCallback(() => {
    Alert.alert(
      'Log out',
      'Are you sure you want to log out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log out',
          style: 'destructive',
          onPress: async () => {
            setLoggingOut(true);
            await supabase.auth.signOut();
            queryClient.clear();
            setLoggingOut(false);
            router.replace('/(auth)/login');
          },
        },
      ]
    );
  }, [router, queryClient]);

  return (
    <ScreenLayout title="Profile">
      {isLoading ? (
        <View className="items-center justify-center py-12">
          <ActivityIndicator size="large" color="#a78bfa" />
        </View>
      ) : (
        <>
          {/* User details */}
          <View className="mb-6 flex-row items-center gap-4 rounded-2xl bg-[#1e293b] p-4">
            {avatarUrl ? (
              <Image
                source={{ uri: avatarUrl }}
                className="h-16 w-16 rounded-full bg-[#334155]"
                contentFit="cover"
              />
            ) : (
              <View className="h-16 w-16 items-center justify-center rounded-full bg-[#334155]">
                <MaterialIcons name="person" size={32} color="#94a3b8" />
              </View>
            )}
            <View className="flex-1">
              <ThemedText className="text-lg font-semibold text-white">
                {displayName}
              </ThemedText>
              {email ? (
                <ThemedText className="mt-0.5 text-sm text-gray-400" numberOfLines={1}>
                  {email}
                </ThemedText>
              ) : null}
            </View>
          </View>

          {/* Streak details */}
          <View className="mb-6 rounded-2xl bg-[#1e293b] p-4">
            <ThemedText className="mb-3 text-base font-semibold text-white">
              Streaks
            </ThemedText>
            <View className="flex-row gap-4">
              <View className="flex-1 flex-row items-center gap-3 rounded-xl bg-[#0f172a] px-4 py-3">
                <MaterialIcons name="whatshot" size={28} color="#f59e0b" />
                <View>
                  <ThemedText className="text-2xl font-bold text-white">
                    {currentStreak}
                  </ThemedText>
                  <ThemedText className="text-sm text-gray-400">
                    Current streak (days)
                  </ThemedText>
                </View>
              </View>
              <View className="flex-1 flex-row items-center gap-3 rounded-xl bg-[#0f172a] px-4 py-3">
                <MaterialIcons name="emoji-events" size={28} color="#a78bfa" />
                <View>
                  <ThemedText className="text-2xl font-bold text-white">
                    {longestStreak}
                  </ThemedText>
                  <ThemedText className="text-sm text-gray-400">
                    Best streak (days)
                  </ThemedText>
                </View>
              </View>
            </View>
          </View>

          {/* Logout */}
          <Pressable
            onPress={handleLogout}
            disabled={loggingOut}
            className="flex-row items-center justify-center gap-2 rounded-xl bg-[#7f1d1d]/40 py-3 active:opacity-80 disabled:opacity-60"
            accessibilityRole="button"
            accessibilityLabel="Log out"
          >
            {loggingOut ? (
              <ActivityIndicator size="small" color="#f87171" />
            ) : (
              <MaterialIcons name="logout" size={22} color="#f87171" />
            )}
            <ThemedText className="text-base font-semibold text-[#f87171]">
              {loggingOut ? 'Logging out…' : 'Log out'}
            </ThemedText>
          </Pressable>
        </>
      )}
    </ScreenLayout>
  );
}
