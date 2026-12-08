import { colors } from "@/theme";
import { Redirect } from "expo-router";
import { ActivityIndicator, View } from "react-native";

import { useAuth } from "@/features/auth/hooks/useAuth";
import { useProfile } from "@/features/profile/hooks";

export default function Index() {
  const { isSignedIn, isInitialized, isBypass } = useAuth();
  const { data: profile, isLoading } = useProfile();

  if (!isInitialized || (isSignedIn && !isBypass && isLoading)) {
    return (
      <View
        className="flex-1 items-center justify-center"
        style={{ backgroundColor: colors.warmIvory }}
      >
        <ActivityIndicator color={colors.dreamLavender} size="large" />
      </View>
    );
  }

  if (!isSignedIn) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  if (!isBypass && profile?.onboarding_completed !== true) {
    return <Redirect href="/(onboarding)" />;
  }

  return <Redirect href="/(tabs)" />;
}
