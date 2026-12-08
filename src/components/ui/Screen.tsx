import { colors } from "@/theme";
import type { ReactNode } from "react";
import { ScrollView, View, type ViewProps } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type ScreenProps = ViewProps & {
  children: ReactNode;
  scroll?: boolean;
  padded?: boolean;
  /** Light ivory for secondary tabs; night for immersive surfaces */
  tone?: "light" | "night";
};

export function Screen({
  children,
  scroll = false,
  padded = true,
  tone = "light",
  style,
  ...rest
}: ScreenProps) {
  const backgroundColor =
    tone === "night" ? colors.nightDeep : colors.warmIvory;

  const content = (
    <View
      className={padded ? "flex-1 px-6 py-4" : "flex-1"}
      style={style}
      {...rest}
    >
      {children}
    </View>
  );

  return (
    <SafeAreaView
      className="flex-1"
      style={{ backgroundColor }}
      edges={["top", "left", "right"]}
    >
      {scroll ? (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 110 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          removeClippedSubviews
        >
          {content}
        </ScrollView>
      ) : (
        content
      )}
    </SafeAreaView>
  );
}
