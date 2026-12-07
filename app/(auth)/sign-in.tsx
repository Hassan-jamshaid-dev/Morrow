import { Button, Screen, TextField } from "@/components/ui";
import { signInWithEmail } from "@/features/auth/api";
import { colors, fonts } from "@/theme";
import { Link, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Text, View } from "react-native";

export default function SignInScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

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
