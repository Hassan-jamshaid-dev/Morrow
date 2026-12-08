import { AnimatedOwl } from "@/features/companion/components/AnimatedOwl";
import { colors, fonts, radii } from "@/theme";
import { ActivityIndicator, Text, View } from "react-native";

import { Button } from "./Button";

export function LoadingBlock({
  label = "Settling in…",
  withOwl = false,
}: {
  label?: string;
  withOwl?: boolean;
}) {
  return (
    <View
      style={{
        alignItems: "center",
        justifyContent: "center",
        borderRadius: radii.xl,
        padding: 28,
        backgroundColor: colors.nightGlass,
        borderWidth: 1,
        borderColor: colors.nightBorder,
      }}
    >
      {withOwl ? (
        <View style={{ marginBottom: 12 }}>
          <AnimatedOwl state="thinking" size={72} showCaption={false} />
        </View>
      ) : (
        <ActivityIndicator color={colors.dreamLavender} />
      )}
      <Text
        style={{
          marginTop: withOwl ? 0 : 12,
          color: colors.hudMuted,
          fontFamily: fonts.body,
          fontSize: 14,
          opacity: 0.9,
        }}
      >
        {label}
      </Text>
    </View>
  );
}

export function EmptyState({
  title,
  body,
  actionLabel,
  onAction,
  withOwl = true,
  owlState = "curious",
}: {
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
  withOwl?: boolean;
  owlState?: "idle" | "curious" | "sleepy" | "happy";
}) {
  return (
    <View
      style={{
        borderRadius: radii.xl,
        padding: 20,
        backgroundColor: colors.nightGlass,
        borderWidth: 1,
        borderColor: colors.nightBorder,
        alignItems: withOwl ? "center" : "flex-start",
      }}
    >
      {withOwl ? (
        <View style={{ marginBottom: 12 }}>
          <AnimatedOwl state={owlState} size={88} showCaption={false} />
        </View>
      ) : null}
      <Text
        style={{
          color: colors.hudText,
          fontFamily: fonts.bodySemibold,
          fontSize: 16,
          textAlign: withOwl ? "center" : "left",
        }}
      >
        {title}
      </Text>
      <Text
        style={{
          marginTop: 8,
          color: colors.hudMuted,
          fontFamily: fonts.body,
          fontSize: 14,
          lineHeight: 21,
          opacity: 0.95,
          textAlign: withOwl ? "center" : "left",
        }}
      >
        {body}
      </Text>
      {actionLabel && onAction ? (
        <View style={{ marginTop: 16, alignSelf: "stretch" }}>
          <Button title={actionLabel} onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <View
      style={{
        marginBottom: 16,
        borderRadius: radii.xl,
        padding: 16,
        backgroundColor: `${colors.softTerracotta}33`,
      }}
    >
      <Text
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.body,
          fontSize: 14,
          lineHeight: 20,
        }}
      >
        {message}
      </Text>
      {onRetry ? (
        <View style={{ marginTop: 12 }}>
          <Button title="Try again" variant="ghost" onPress={onRetry} />
        </View>
      ) : null}
    </View>
  );
}

export function OfflineBanner({
  message = "You’re offline — drafts stay on this device until you’re back.",
}: {
  message?: string;
}) {
  return (
    <View
      style={{
        marginBottom: 12,
        borderRadius: radii.lg,
        paddingHorizontal: 14,
        paddingVertical: 10,
        backgroundColor: `${colors.mistyBlue}28`,
      }}
    >
      <Text
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.bodyMedium,
          fontSize: 13,
          lineHeight: 18,
        }}
      >
        {message}
      </Text>
    </View>
  );
}
