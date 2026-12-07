import { Button, Screen, TextField } from "@/components/ui";
import { requestPasswordReset } from "@/features/auth/api";
import { colors, fonts } from "@/theme";
import { Link, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Text, View } from "react-native";

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleReset() {
    if (!email.trim()) {
      Alert.alert("Email needed", "Enter the email for your Morrow account.");
      return;
    }

    setLoading(true);
    const { error } = await requestPasswordReset(email);
    setLoading(false);

    if (error) {
      Alert.alert("Could not send reset", error.message);
      return;
    }

    Alert.alert(
      "Check your inbox",
      "If an account exists for that email, we sent a reset link.",
      [{ text: "OK", onPress: () => router.replace("/(auth)/sign-in") }],
    );
  }

  return (
    <Screen scroll>
      <View className="mb-8 mt-10">
        <Text
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.brand,
            fontSize: 32,
          }}
        >
          Forgot password
        </Text>
        <Text
          className="mt-2"
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.body,
            fontSize: 16,
            opacity: 0.8,
          }}
        >
          We will email a secure link so you can choose a new password.
        </Text>
      </View>

      <TextField
        label="Email"
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
        value={email}
        onChangeText={setEmail}
        placeholder="you@school.edu"
      />

      <Button title="Send reset link" onPress={handleReset} loading={loading} />

      <Link href="/(auth)/sign-in" asChild>
        <Text
          className="mt-6 text-center"
          style={{
            color: colors.mistyBlue,
            fontFamily: fonts.bodyMedium,
            fontSize: 15,
          }}
        >
          Back to sign in
        </Text>
      </Link>
    </Screen>
  );
}
