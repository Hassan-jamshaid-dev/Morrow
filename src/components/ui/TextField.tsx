import { colors, fonts } from "@/theme";
import { Text, TextInput, View, type TextInputProps } from "react-native";

type TextFieldProps = TextInputProps & {
  label: string;
  error?: string;
};

export function TextField({
  label,
  error,
  style,
  ...rest
}: TextFieldProps) {
  return (
    <View className="mb-4">
      <Text
        className="mb-2"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.bodyMedium,
          fontSize: 14,
        }}
      >
        {label}
      </Text>
      <TextInput
        className="rounded-2xl px-4 py-3.5"
        placeholderTextColor={`${colors.deepCharcoalPlum}66`}
        style={[
          {
            backgroundColor: colors.softSand,
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.body,
            fontSize: 16,
          },
          style,
        ]}
        {...rest}
      />
      {error ? (
        <Text
          className="mt-1.5"
          style={{
            color: colors.softTerracotta,
            fontFamily: fonts.body,
            fontSize: 13,
          }}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}
