import "../global.css";

import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";
import { useEffect } from "react";

import { AppHeader } from "@/components/app-header";
import { AuthDeepLinkHandler } from "@/components/auth-deep-link-handler";
import { ErrorBoundary } from "@/components/error-boundary";
import { SplashScreenController } from "@/components/splash-screen-controller";
import { StreakRecorder } from "@/components/streak-recorder";
import { useAuthContext } from "@/hooks/use-auth-context";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { initNotifications } from "@/lib/notifications";
import { queryClient } from "@/lib/query-client";
import AuthProvider from "@/providers/auth-provider";
import { View } from "react-native";

function RootNavigator() {
  const { isLoggedIn } = useAuthContext();

  useEffect(() => {
    if (isLoggedIn) {
      initNotifications().catch(() => {});
    }
  }, [isLoggedIn]);

  return (
    <>
      {isLoggedIn && <StreakRecorder />}
      <View style={{ flex: 1 }}>
        {isLoggedIn && <AppHeader />}
        <Stack screenOptions={{ headerShown: false }} style={{ flex: 1 }}>
          <Stack.Protected guard={isLoggedIn}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="task" />
            <Stack.Screen name="list" />
            <Stack.Screen name="habit" />
            <Stack.Screen
              name="modal"
              options={{ presentation: "modal", title: "Modal" }}
            />
          </Stack.Protected>
          <Stack.Protected guard={!isLoggedIn}>
            <Stack.Screen name="login" />
          </Stack.Protected>
          <Stack.Screen name="+not-found" />
        </Stack>
      </View>
    </>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <AuthProvider>
        <QueryClientProvider client={queryClient}>
          <ErrorBoundary>
            <SplashScreenController />
            <AuthDeepLinkHandler />
            <RootNavigator />
            <StatusBar style="light" />
          </ErrorBoundary>
        </QueryClientProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
