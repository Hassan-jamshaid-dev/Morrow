import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

import { useMotionPreference } from "./motionPreference";

/**
 * Respects system Reduce Motion OR the in-app preference toggle.
 * When true, skip loops and prefer static poses.
 */
export function useReducedMotion(): boolean {
  const [systemReduced, setSystemReduced] = useState(false);
  const preferReduced = useMotionPreference((s) => s.preferReducedMotion);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (mounted) setSystemReduced(value);
    });
    const sub = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setSystemReduced,
    );
    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);

  return systemReduced || preferReduced;
}
