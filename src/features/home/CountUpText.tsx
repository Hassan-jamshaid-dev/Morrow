import { useReducedMotion } from "@/theme";
import { useEffect, useRef, useState } from "react";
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
  const shownRef = useRef(value);

  useEffect(() => {
    if (reduced) {
      // Defer so we never sync-set during effect body (lint + React Compiler).
      const id = requestAnimationFrame(() => {
        shownRef.current = value;
        setShown(value);
      });
      return () => cancelAnimationFrame(id);
    }

    const start = shownRef.current;
    const delta = value - start;
    if (delta === 0) return;

    const startedAt = Date.now();
    let frame = 0;
    const tick = () => {
      const t = Math.min(1, (Date.now() - startedAt) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(start + delta * eased);
      shownRef.current = next;
      setShown(next);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [durationMs, reduced, value]);

  return (
    <Text style={style} accessibilityLabel={`${value}`}>
      {reduced ? value : shown}
    </Text>
  );
}
