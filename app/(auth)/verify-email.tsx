import { Button, Screen } from "@/components/ui";
import { resendVerificationEmail } from "@/features/auth/api";
import { colors, fonts } from "@/theme";
import { Link, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Text, View } from "react-native";

export default function VerifyEmailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();
  const email = typeof params.email === "string" ? params.email : "";
  const [loading, setLoading] = useState(false);

  async function handleResend() {
    if (!email) {
      Alert.alert("Missing email", "Go back and sign up again to resend.");
      return;
    }

    setLoading(true);
    const { error } = await resendVerificationEmail(email);
    setLoading(false);

    if (error) {
      Alert.alert("Could not resend", error.message);
      return;
    }

    Alert.alert("Email sent", "Check your inbox for the verification link.");
  }

  return (
    <Screen>
      <View className="mb-8 mt-10">
        <Text
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.brand,
            fontSize: 32,
          }}
        >
          Verify your email
        </Text>
        <Text
          className="mt-3"
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.body,
            fontSize: 16,
            lineHeight: 24,
            opacity: 0.85,
          }}
        >
          We sent a confirmation link
          {email ? ` to ${email}` : ""}. Open it to activate your account, then
          return here to sign in.
        </Text>
      </View>

      <View
        className="mb-8 rounded-3xl p-5"
        style={{ backgroundColor: colors.softSand }}
      >
        <Text
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.body,
            fontSize: 15,
            lineHeight: 22,
          }}
        >
          Tip: check spam or promotions if the message is slow to arrive. Your
          nest will be ready once email is confirmed.
        </Text>
      </View>

      <Button
        title="Resend verification email"
        variant="secondary"
        onPress={handleResend}
        loading={loading}
      />
      <View className="mt-3">
        <Button
          title="I verified — sign in"
          onPress={() => router.replace("/(auth)/sign-in")}
        />
      </View>

      <Link href="/(auth)/sign-up" asChild>
        <Text
          className="mt-6 text-center"
          style={{
            color: colors.mistyBlue,
            fontFamily: fonts.bodyMedium,
            fontSize: 15,
          }}
        >
          Use a different email
        </Text>
      </Link>
    </Screen>
  );
}
