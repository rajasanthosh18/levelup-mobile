import { useAuthContext } from '@/hooks/use-auth-context';
import { useProfile } from '@/hooks/use-profile';
import { View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { InboxStyleTaskPage } from '@/components/inbox-style-task-page';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

export default function RewardsScreen() {
  const { session } = useAuthContext();
  const userId = session?.user?.id;
  const { currentStreak, longestStreak, isLoading } = useProfile(userId);

  return (
    <View style={{ flex: 1 }}>
      {!isLoading && (currentStreak > 0 || longestStreak > 0) && (
        <View className="mx-4 mt-2 mb-1 flex-row items-center gap-3 rounded-xl bg-[#1e293b] px-4 py-3">
          <MaterialIcons name="whatshot" size={28} color="#f59e0b" />
          <View>
            <ThemedText className="text-base font-semibold text-white">
              {currentStreak} day streak
            </ThemedText>
            {longestStreak > 0 && (
              <ThemedText className="text-sm text-gray-400">
                Best: {longestStreak} days
              </ThemedText>
            )}
          </View>
        </View>
      )}
      <InboxStyleTaskPage title="Rewards" fabColor="#a78bfa" />
    </View>
  );
}
