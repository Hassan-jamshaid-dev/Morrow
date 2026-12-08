import { useReducedMotion } from "@/theme";
import { useEffect, useState } from "react";
import { Text, type StyleProp, type TextStyle } from "react-native";

type CountUpTextProps = {
  value: number;
  style?: StyleProp<TextStyle>;
  durationMs?: number;
};

/** Coins / XP digits that ease toward the latest value. */
export function CountUpText({
  value,
  style,
  durationMs = 700,
}: CountUpTextProps) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(value);

  useEffect(() => {
    if (reduced) {
      setShown(value);
      return;
    }
    const start = shown;
    const delta = value - start;
    if (delta === 0) return;
    const startedAt = Date.now();
    let frame = 0;
    const tick = () => {
      const t = Math.min(1, (Date.now() - startedAt) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(start + delta * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // intentionally only re-run when target value changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [durationMs, reduced, value]);

  return (
    <Text style={style} accessibilityLabel={`${value}`}>
      {shown}
    </Text>
  );
}
