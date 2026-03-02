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

import { AuthDeepLinkHandler } from "@/components/auth-deep-link-handler";
import { AuthRedirectGuard } from "@/components/auth-redirect-guard";
import { ErrorBoundary } from "@/components/error-boundary";
import { SplashScreenController } from "@/components/splash-screen-controller";
import { TopBarProvider } from "@/components/top-bar-context";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { queryClient } from "@/lib/query-client";
import AuthProvider from "@/providers/auth-provider";

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <AuthProvider>
        <QueryClientProvider client={queryClient}>
          <ErrorBoundary>
            <TopBarProvider>
              <SplashScreenController />
              <AuthDeepLinkHandler />
              <AuthRedirectGuard />
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="(app)" />
                <Stack.Screen name="(auth)" />
                <Stack.Screen name="auth/callback" />
                <Stack.Screen name="+not-found" />
              </Stack>
              <StatusBar style="light" />
            </TopBarProvider>
          </ErrorBoundary>
        </QueryClientProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
