import { Slot, Redirect } from "expo-router";
import { ActivityIndicator, View } from "react-native";

import { useAuthContext } from "@/hooks/use-auth-context";

export default function AuthLayout() {
  const { isLoggedIn, isLoading } = useAuthContext();

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#0f172a" }}>
        <ActivityIndicator size="large" color="#a78bfa" />
      </View>
    );
  }

  if (isLoggedIn) {
    return <Redirect href="/(app)/(tabs)" />;
  }

  return <Slot />;
}

