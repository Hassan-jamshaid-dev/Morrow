import { Button, Screen, SoftCard } from "@/components/ui";
import { LoadingBlock } from "@/components/ui/StateViews";
import { signOut } from "@/features/auth/api";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { AnimatedOwl } from "@/features/companion/components/AnimatedOwl";
import { useEquippedCosmetics } from "@/features/companion/hooks";
import { usePlayerProgress } from "@/features/progress/hooks";
import { useCelebrationBus } from "@/features/progression/celebrationBus";
import { useProfile } from "@/features/profile/hooks";
import { colors, fonts } from "@/theme";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Text, View } from "react-native";

export default function ProfileScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { data: profile, isLoading } = useProfile();
  const { data: progress } = usePlayerProgress();
  const { companion, outfit } = useEquippedCosmetics();
  const owlState = useCelebrationBus((s) => s.owlState);
  const [loading, setLoading] = useState(false);

  async function handleSignOut() {
    setLoading(true);
    const { error } = await signOut();
    setLoading(false);

    if (error) {
      Alert.alert("Sign out failed", error.message);
      return;
    }

    router.replace("/(auth)/sign-in");
  }

  return (
    <Screen scroll tone="night">
      <Text
        className="mb-2 mt-4"
        style={{
          color: colors.hudMuted,
          fontFamily: fonts.bodySemibold,
          fontSize: 13,
          letterSpacing: 1.2,
          textTransform: "uppercase",
        }}
      >
        Profile
      </Text>
      <Text
        className="mb-6"
        style={{
          color: colors.hudText,
          fontFamily: fonts.brand,
          fontSize: 34,
        }}
      >
        {profile?.display_name?.trim() || "Your account"}
      </Text>

      {isLoading ? <LoadingBlock label="Loading profile…" /> : null}

      <SoftCard tone="night" style={{ marginBottom: 20, alignItems: "center" }} elevated>
        <AnimatedOwl
          state={owlState === "idle" ? "welcoming" : owlState}
          evolutionStage={companion?.evolution_stage ?? "hatchling"}
          outfitColor={outfit?.accent_color ?? colors.dreamLavender}
          companionVariant={companion?.companion_id ?? "owl"}
          size={96}
          showCaption
        />
        <Text
          style={{
            marginTop: 8,
            color: colors.hudText,
            fontFamily: fonts.body,
            fontSize: 14,
            lineHeight: 20,
            textAlign: "center",
          }}
        >
          Level {progress?.level ?? 1} · {progress?.total_xp ?? 0} XP ·{" "}
          {progress?.coins ?? 0} coins
          {"\n"}
          {user?.email ?? "signed in"}
        </Text>
      </SoftCard>

      <View className="gap-3">
        <Button
          title="Settings"
          onPress={() => router.push("/settings")}
          accessibilityLabel="Open settings"
        />
        <Button
          title="Goals"
          variant="secondary"
          onPress={() => router.push("/goals")}
        />
        <Button
          title="Companions"
          variant="ghost"
          onPress={() => router.push("/companions")}
        />
        <Button
          title="Study groups"
          variant="ghost"
          onPress={() => router.push("/groups")}
        />
        <Button
          title="Shop & nest"
          variant="ghost"
          onPress={() => router.push("/shop")}
        />
        <Button
          title="Sign out"
          variant="warm"
          onPress={handleSignOut}
          loading={loading}
        />
      </View>
    </Screen>
  );
}
