import { Screen } from "@/components/ui";
import { useFocusHistory } from "@/features/focus/hooks";
import { colors, fonts } from "@/theme";
import { Text, View } from "react-native";

export default function FocusHistoryScreen() {
  const { data: sessions = [], isLoading } = useFocusHistory();

  return (
    <Screen scroll>
      {isLoading ? (
        <Text style={{ fontFamily: fonts.body, color: colors.deepCharcoalPlum }}>
          Loading…
        </Text>
      ) : sessions.length === 0 ? (
        <View
          className="rounded-3xl p-5"
          style={{ backgroundColor: colors.softSand }}
        >
          <Text
            style={{
              color: colors.deepCharcoalPlum,
              fontFamily: fonts.body,
            }}
          >
            Finished focus sessions will appear here.
          </Text>
        </View>
      ) : (
        sessions.map((s) => (
          <View
            key={s.id}
            className="mb-3 rounded-2xl px-4 py-3"
            style={{ backgroundColor: colors.softSand }}
          >
            <Text
              style={{
                color: colors.deepCharcoalPlum,
                fontFamily: fonts.bodySemibold,
                fontSize: 16,
                textTransform: "capitalize",
              }}
            >
              {s.status}
            </Text>
            <Text
              className="mt-1"
              style={{
                color: colors.deepCharcoalPlum,
                fontFamily: fonts.body,
                fontSize: 13,
                opacity: 0.75,
              }}
            >
              {new Date(s.started_at).toLocaleString()} ·{" "}
              {s.elapsed_seconds ?? 0}s / {s.planned_seconds}s
              {s.status === "completed"
                ? ` · +${s.xp_awarded} XP · +${s.coins_awarded} coins`
                : ""}
            </Text>
          </View>
        ))
      )}
    </Screen>
  );
}
