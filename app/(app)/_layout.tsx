import { Slot, Redirect } from "expo-router";
import { useEffect } from "react";
import { View } from "react-native";

import { AppHeader } from "@/components/app-header";
import { StreakRecorder } from "@/components/streak-recorder";
import { useAuthContext } from "@/hooks/use-auth-context";
import { initNotifications } from "@/lib/notifications";

export default function AppLayout() {
  const { isLoggedIn } = useAuthContext();

  useEffect(() => {
    if (isLoggedIn) {
      initNotifications().catch(() => {});
    }
  }, [isLoggedIn]);

  if (!isLoggedIn) {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <>
      <StreakRecorder />
      <View style={{ flex: 1 }}>
        <AppHeader />
        <Slot />
      </View>
    </>
  );
}

