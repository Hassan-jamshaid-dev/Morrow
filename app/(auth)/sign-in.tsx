import { Button, Screen, TextField } from "@/components/ui";
import { bypassSignIn, signInWithEmail } from "@/features/auth/api";
import { colors, fonts } from "@/theme";
import { Link, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Text, View } from "react-native";

export default function SignInScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [bypassLoading, setBypassLoading] = useState(false);

  async function handleSignIn() {
    if (!email.trim() || !password) {
      Alert.alert("Missing details", "Enter your email and password to continue.");
      return;
    }

    setLoading(true);
    const { error } = await signInWithEmail(email, password);
    setLoading(false);

    if (error) {
      Alert.alert("Sign in failed", error.message);
      return;
    }

    router.replace("/");
  }

  async function handleBypassSignIn() {
    setBypassLoading(true);
    try {
      await bypassSignIn();
      router.replace("/(tabs)");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not bypass sign in.";
      Alert.alert("Bypass failed", message);
    } finally {
      setBypassLoading(false);
    }
  }

  return (
    <Screen scroll>
      <View className="mb-10 mt-10">
        <Text
          style={{
            color: colors.dreamLavender,
            fontFamily: fonts.brand,
            fontSize: 42,
          }}
        >
          Morrow
        </Text>
        <Text
          className="mt-2"
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.heading,
            fontSize: 22,
          }}
        >
          Welcome back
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
          Sign in to continue your cozy study journey.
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
        autoComplete="password"
        value={password}
        onChangeText={setPassword}
        placeholder="Your password"
      />

      <Link href="/(auth)/forgot-password" asChild>
        <Text
          className="mb-6 self-end"
          style={{
            color: colors.mistyBlue,
            fontFamily: fonts.bodyMedium,
            fontSize: 14,
          }}
        >
          Forgot password?
        </Text>
      </Link>

      <Button title="Sign in" onPress={handleSignIn} loading={loading} />

      <Button
        title="by-pass sign in(test)"
        variant="warm"
        onPress={handleBypassSignIn}
        loading={bypassLoading}
        disabled={loading}
        style={{
          marginTop: 28,
          minHeight: 64,
          paddingVertical: 22,
          borderWidth: 2,
          borderColor: colors.deepCharcoalPlum,
        }}
      />

      <View className="mt-6 flex-row justify-center gap-1">
        <Text
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.body,
            fontSize: 15,
          }}
        >
          New here?
        </Text>
        <Link href="/(auth)/sign-up" asChild>
          <Text
            style={{
              color: colors.dreamLavender,
              fontFamily: fonts.bodySemibold,
              fontSize: 15,
            }}
          >
            Create an account
          </Text>
        </Link>
      </View>
    </Screen>
  );
}
