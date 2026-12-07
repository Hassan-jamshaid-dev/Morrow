import { Button, Screen, TextField } from "@/components/ui";
import { updatePassword } from "@/features/auth/api";
import { colors, fonts } from "@/theme";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Text, View } from "react-native";

export default function ResetPasswordScreen() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleUpdate() {
    if (password.length < 8) {
      Alert.alert("Weak password", "Use at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert("Passwords differ", "Make sure both passwords match.");
      return;
    }

    setLoading(true);
    const { error } = await updatePassword(password);
    setLoading(false);

    if (error) {
      Alert.alert("Could not update password", error.message);
      return;
    }

    Alert.alert("Password updated", "You can continue into Morrow.", [
      { text: "OK", onPress: () => router.replace("/") },
    ]);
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
          Choose a new password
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
          Open this screen from the email reset link, then set a fresh password.
        </Text>
      </View>

      <TextField
        label="New password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        placeholder="At least 8 characters"
      />
      <TextField
        label="Confirm new password"
        secureTextEntry
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        placeholder="Repeat password"
      />

      <Button
        title="Update password"
        onPress={handleUpdate}
        loading={loading}
      />
    </Screen>
  );
}
