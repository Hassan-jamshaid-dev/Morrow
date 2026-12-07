import { Button, Screen } from "@/components/ui";
import { computeElapsedSeconds } from "@/features/focus/api";
import {
  useActiveFocusSession,
  useFocusMutations,
} from "@/features/focus/hooks";
import {
  clearActiveFocus,
  saveActiveFocus,
} from "@/features/offline/focusPersist";
import { colors, fonts } from "@/theme";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Text, View } from "react-native";

function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function ActiveFocusScreen() {
  const router = useRouter();
  const { data: session, refetch } = useActiveFocusSession();
  const { pause, resume, finish, cancel } = useFocusMutations();
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (session === null) {
      router.replace("/focus");
    }
  }, [session, router]);

  useEffect(() => {
    if (!session) return;
    if (session.status === "active" || session.status === "paused") {
      saveActiveFocus({
        sessionId: session.id,
        plannedSeconds: session.planned_seconds,
        startedAt: session.started_at,
        status: session.status,
      }).catch(() => undefined);
    }
  }, [session]);

  if (!session) {
    return (
      <Screen>
        <Text style={{ fontFamily: fonts.body, color: colors.deepCharcoalPlum }}>
          Reconciling session…
        </Text>
      </Screen>
    );
  }

  const elapsed = computeElapsedSeconds(session, now);
  const remaining = Math.max(session.planned_seconds - elapsed, 0);
  const progress = Math.min(elapsed / session.planned_seconds, 1);

  return (
    <Screen>
      <Text
        className="mt-6 text-center"
        style={{
          color: colors.mistyBlue,
          fontFamily: fonts.bodySemibold,
          fontSize: 13,
          letterSpacing: 1.2,
          textTransform: "uppercase",
        }}
      >
        {session.status === "paused" ? "Paused" : "Focusing"}
      </Text>

      <Text
        className="mt-4 text-center"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.brand,
          fontSize: 56,
        }}
      >
        {formatClock(remaining)}
      </Text>

      <Text
        className="mt-2 text-center"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.body,
          fontSize: 14,
          opacity: 0.7,
        }}
      >
        Elapsed {formatClock(elapsed)} of{" "}
        {formatClock(session.planned_seconds)}
      </Text>

      <View
        className="mx-auto mt-8 h-3 w-full max-w-sm overflow-hidden rounded-full"
        style={{ backgroundColor: colors.softSand }}
      >
        <View
          className="h-full rounded-full"
          style={{
            width: `${progress * 100}%`,
            backgroundColor: colors.dreamLavender,
          }}
        />
      </View>

      <View className="mt-10 gap-3">
        {session.status === "paused" ? (
          <Button
            title="Resume"
            onPress={async () => {
              await resume.mutateAsync(session.id);
              refetch();
            }}
            loading={resume.isPending}
          />
        ) : (
          <Button
            title="Pause"
            variant="secondary"
            onPress={async () => {
              await pause.mutateAsync(session.id);
              refetch();
            }}
            loading={pause.isPending}
          />
        )}

        <Button
          title="Finish"
          variant="warm"
          onPress={async () => {
            try {
              await finish.mutateAsync({
                sessionId: session.id,
                idempotencyKey: `focus_finish:${session.id}`,
              });
              // XP toast + owl via ProgressionHost (server ledger only)
              router.replace("/focus/history");
            } catch (error) {
              Alert.alert(
                "Could not finish",
                error instanceof Error ? error.message : "Try again.",
              );
            }
          }}
          loading={finish.isPending}
        />

        <Button
          title="Cancel (no rewards)"
          variant="ghost"
          onPress={() => {
            Alert.alert("Cancel session?", "No XP or coins will be awarded.", [
              { text: "Keep going", style: "cancel" },
              {
                text: "Cancel session",
                style: "destructive",
                onPress: async () => {
                  await cancel.mutateAsync(session.id);
                  router.replace("/focus");
                },
              },
            ]);
          }}
        />
      </View>
    </Screen>
  );
}
