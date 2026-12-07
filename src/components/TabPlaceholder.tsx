import { Screen } from "@/components/ui";
import { colors, fonts } from "@/theme";
import { Text, View } from "react-native";

type TabPlaceholderProps = {
  title: string;
  eyebrow: string;
  body: string;
};

export function TabPlaceholder({ title, eyebrow, body }: TabPlaceholderProps) {
  return (
    <Screen>
      <Text
        className="mb-2 mt-4"
        style={{
          color: colors.mistyBlue,
          fontFamily: fonts.bodySemibold,
          fontSize: 13,
          letterSpacing: 1.2,
          textTransform: "uppercase",
        }}
      >
        {eyebrow}
      </Text>
      <Text
        className="mb-3"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.brand,
          fontSize: 34,
        }}
      >
        {title}
      </Text>
      <View
        className="rounded-3xl p-5"
        style={{ backgroundColor: colors.softSand }}
      >
        <Text
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.body,
            fontSize: 16,
            lineHeight: 24,
          }}
        >
          {body}
        </Text>
      </View>
      <View
        className="mt-6 h-2 w-24 rounded-full"
        style={{ backgroundColor: colors.dreamLavender }}
      />
    </Screen>
  );
}
