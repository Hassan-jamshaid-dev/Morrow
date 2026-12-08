import "../global.css";

import { AppProviders } from "@/providers/AppProviders";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useProfile } from "@/features/profile/hooks";
import { colors, fonts } from "@/theme";
import {
  Fraunces_500Medium,
  Fraunces_600SemiBold,
} from "@expo-google-fonts/fraunces";
import {
  Nunito_400Regular,
  Nunito_500Medium,
  Nunito_600SemiBold,
  Nunito_700Bold,
} from "@expo-google-fonts/nunito";
import { useFonts } from "expo-font";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";

SplashScreen.preventAutoHideAsync().catch(() => undefined);

function AuthGate({ children }: { children: React.ReactNode }) {
  const { isSignedIn, isInitialized, isBypass } = useAuth();
  const { data: profile, isLoading: profileLoading, isFetching } = useProfile();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!isInitialized) return;

    const inAuthGroup = segments[0] === "(auth)";
    const inOnboardingGroup = segments[0] === "(onboarding)";

    if (!isSignedIn) {
      if (!inAuthGroup) {
        router.replace("/(auth)/sign-in");
      }
      return;
    }

    if (!isBypass && (profileLoading || isFetching)) return;

    const onboardingDone = isBypass || profile?.onboarding_completed === true;

    if (!onboardingDone && !inOnboardingGroup) {
      router.replace("/(onboarding)");
      return;
    }

    if (onboardingDone && (inAuthGroup || inOnboardingGroup)) {
      router.replace("/(tabs)");
    }
  }, [
    isBypass,
    isFetching,
    isInitialized,
    isSignedIn,
    profile?.onboarding_completed,
    profileLoading,
    router,
    segments,
  ]);

  if (!isInitialized || (isSignedIn && !isBypass && profileLoading)) {
    return (
      <View
        className="flex-1 items-center justify-center"
        style={{ backgroundColor: colors.nightDeep }}
      >
        <ActivityIndicator color={colors.dreamLavender} size="large" />
      </View>
    );
  }

  return children;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Fraunces_500Medium,
    Fraunces_600SemiBold,
    Nunito_400Regular,
    Nunito_500Medium,
    Nunito_600SemiBold,
    Nunito_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return (
      <View
        className="flex-1 items-center justify-center"
        style={{ backgroundColor: colors.nightDeep }}
      >
        <ActivityIndicator color={colors.dreamLavender} size="large" />
      </View>
    );
  }

  return (
    <AppProviders>
      <StatusBar style="light" />
      <AuthGate>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.nightDeep },
            headerTitleStyle: { fontFamily: fonts.heading },
            animation: "fade_from_bottom",
            animationDuration: 380,
          }}
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(onboarding)" />
          <Stack.Screen name="planner" options={{ headerShown: false }} />
          <Stack.Screen name="habits" options={{ headerShown: false }} />
          <Stack.Screen name="focus" options={{ headerShown: false }} />
          <Stack.Screen name="shop" options={{ headerShown: false }} />
          <Stack.Screen name="wellness" options={{ headerShown: false }} />
          <Stack.Screen name="companion" options={{ headerShown: false }} />
          <Stack.Screen name="world" options={{ headerShown: false }} />
          <Stack.Screen name="achievements" options={{ headerShown: false }} />
          <Stack.Screen name="challenges" options={{ headerShown: false }} />
          <Stack.Screen name="settings" options={{ headerShown: false }} />
          <Stack.Screen name="goals" options={{ headerShown: false }} />
          <Stack.Screen name="study-plan" options={{ headerShown: false }} />
          <Stack.Screen name="companions" options={{ headerShown: false }} />
          <Stack.Screen name="events" options={{ headerShown: false }} />
          <Stack.Screen name="groups" options={{ headerShown: false }} />
        </Stack>
      </AuthGate>
    </AppProviders>
  );
}
