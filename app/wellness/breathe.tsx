import { Button, Chip, Screen } from "@/components/ui";
import { GROUNDING_EXERCISES } from "@/features/wellness/exercises";
import { colors, fonts } from "@/theme";
import { useState } from "react";
import { Text, View } from "react-native";

export default function BreatheScreen() {
  const [activeId, setActiveId] = useState(GROUNDING_EXERCISES[0].id);
  const [step, setStep] = useState(0);
  const exercise =
    GROUNDING_EXERCISES.find((e) => e.id === activeId) ?? GROUNDING_EXERCISES[0];

  return (
    <Screen scroll>
      <View className="mb-4 flex-row flex-wrap">
        {GROUNDING_EXERCISES.map((item) => (
          <Chip
            key={item.id}
            label={item.title}
            selected={activeId === item.id}
            onPress={() => {
              setActiveId(item.id);
              setStep(0);
            }}
          />
        ))}
      </View>

      <View
        className="mb-5 rounded-3xl p-5"
        style={{ backgroundColor: colors.softSand }}
      >
        <Text
          style={{
            color: colors.mistyBlue,
            fontFamily: fonts.bodySemibold,
            fontSize: 13,
          }}
        >
          {exercise.durationLabel}
        </Text>
        <Text
          className="mt-3"
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.heading,
            fontSize: 22,
          }}
        >
          {exercise.steps[step]}
        </Text>
        <Text
          className="mt-4"
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.body,
            fontSize: 13,
            opacity: 0.7,
          }}
        >
          Step {step + 1} of {exercise.steps.length}
        </Text>
      </View>

      <View className="gap-3">
        <Button
          title={step < exercise.steps.length - 1 ? "Next" : "Done"}
          onPress={() =>
            setStep((s) => Math.min(s + 1, exercise.steps.length - 1))
          }
        />
        <Button
          title="Restart"
          variant="ghost"
          onPress={() => setStep(0)}
        />
      </View>
    </Screen>
  );
}
