import { Slot, Redirect } from "expo-router";

import { useAuthContext } from "@/hooks/use-auth-context";

export default function AuthLayout() {
  const { isLoggedIn } = useAuthContext();

  if (isLoggedIn) {
    return <Redirect href="/(app)/(tabs)" />;
  }

  return <Slot />;
}

