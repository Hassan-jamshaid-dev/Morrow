import { Button, Screen, SoftCard } from "@/components/ui";
import { moodLabel } from "@/features/wellness/moods";
import { useJournalEntries, useWellbeingHistory } from "@/features/wellness/hooks";
import { colors, fonts } from "@/theme";
import { useRouter } from "expo-router";
import { Text, View } from "react-native";

export default function WellnessScreen() {
  const router = useRouter();
  const { data: checkIns = [] } = useWellbeingHistory();
  const { data: journals = [] } = useJournalEntries();
  const latest = checkIns[0];

  return (
    <Screen scroll>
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
        Wellness
      </Text>
      <Text
        className="mb-3"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.brand,
          fontSize: 34,
        }}
      >
        Soft space
      </Text>
      <Text
        className="mb-6"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.body,
          fontSize: 15,
          lineHeight: 22,
          opacity: 0.85,
        }}
      >
        Mood and journal stay on your account only. They never grant XP, and the
        owl never reads them.
      </Text>

      <SoftCard style={{ marginBottom: 20 }} elevated>
        <Text
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.bodySemibold,
            fontSize: 16,
          }}
        >
          Today’s check-in
        </Text>
        <Text
          className="mt-2 mb-4"
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.body,
            fontSize: 14,
            lineHeight: 20,
            opacity: 0.8,
          }}
        >
          {latest
            ? latest.skipped
              ? `Last visit skipped · ${new Date(latest.created_at).toLocaleDateString()}`
              : `${moodLabel(latest.mood)} · ${new Date(latest.created_at).toLocaleDateString()}`
            : "Optional — skip anytime."}
        </Text>
        <View className="gap-3">
          <Button
            title="Mood check-in"
            onPress={() => router.push("/wellness/check-in")}
          />
          <Button
            title="History"
            variant="ghost"
            onPress={() => router.push("/wellness/history")}
          />
        </View>
      </SoftCard>

      <SoftCard style={{ marginBottom: 20 }}>
        <Text
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.bodySemibold,
            fontSize: 16,
          }}
        >
          Journal
        </Text>
        <Text
          className="mt-2 mb-4"
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.body,
            fontSize: 14,
            opacity: 0.8,
          }}
        >
          {journals.length} private{" "}
          {journals.length === 1 ? "entry" : "entries"} · tags + search
        </Text>
        <Button
          title="Open journal"
          variant="secondary"
          onPress={() => router.push("/wellness/journal")}
        />
      </SoftCard>

      <View className="gap-3">
        <Button
          title="Breathing & grounding"
          variant="warm"
          onPress={() => router.push("/wellness/breathe")}
        />
      </View>
    </Screen>
  );
}
