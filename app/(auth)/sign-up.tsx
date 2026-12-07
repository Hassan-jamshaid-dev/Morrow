import { Button, Screen, TextField } from "@/components/ui";
import { signUpWithEmail } from "@/features/auth/api";
import { colors, fonts } from "@/theme";
import { Link, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Text, View } from "react-native";

export default function SignUpScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSignUp() {
    if (!email.trim() || !password) {
      Alert.alert("Missing details", "Email and password are required.");
      return;
    }
    if (password.length < 8) {
      Alert.alert("Weak password", "Use at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert("Passwords differ", "Make sure both passwords match.");
      return;
    }

    setLoading(true);
    const { data, error } = await signUpWithEmail(email, password);
    setLoading(false);

    if (error) {
      Alert.alert("Sign up failed", error.message);
      return;
    }

    if (data.session) {
      router.replace("/");
      return;
    }

    router.replace({
      pathname: "/(auth)/verify-email",
      params: { email: email.trim() },
    });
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
          Create your nest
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
          Email and password only — no social login required for Phase 1.
        </Text>
      </View>

      <TextField
        label="Email"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
        placeholder="you@school.edu"
      />
      <TextField
        label="Password"
        secureTextEntry
        autoComplete="new-password"
        value={password}
        onChangeText={setPassword}
        placeholder="At least 8 characters"
      />
      <TextField
        label="Confirm password"
        secureTextEntry
        autoComplete="new-password"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        placeholder="Repeat password"
      />

      <Button title="Sign up" onPress={handleSignUp} loading={loading} />

      <View className="mt-6 flex-row justify-center gap-1">
        <Text
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.body,
            fontSize: 15,
          }}
        >
          Already have an account?
        </Text>
        <Link href="/(auth)/sign-in" asChild>
          <Text
            style={{
              color: colors.dreamLavender,
              fontFamily: fonts.bodySemibold,
              fontSize: 15,
            }}
          >
            Sign in
          </Text>
        </Link>
      </View>
    </Screen>
  );
}
