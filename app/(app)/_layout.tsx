import { Slot, Redirect } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";

import { StreakRecorder } from "@/components/streak-recorder";
import { useAuthContext } from "@/hooks/use-auth-context";

export default function AppLayout() {
  const { isLoggedIn, isLoading } = useAuthContext();

  useEffect(() => {
    if (!isLoggedIn) return;
    import("@/lib/notifications")
      .then((m) => {
        m.initNotifications();
        m.scheduleDailyMorningScheduleReminder();
      })
      .catch(() => {});
  }, [isLoggedIn]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#151718" }}>
        <ActivityIndicator size="large" color="#a78bfa" />
      </View>
    );
  }

  if (!isLoggedIn) {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <>
      <StreakRecorder />
      <View style={{ flex: 1 }}>
        <Slot />
      </View>
    </>
  );
}

