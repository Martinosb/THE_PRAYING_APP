import React, { useEffect, useState } from "react";
import { AccessibilityInfo, View } from "react-native";
import {
  GlassView,
  isGlassEffectAPIAvailable,
  isLiquidGlassAvailable,
} from "expo-glass-effect";
import { useAppTheme } from "../theme";

function useReduceTransparency() {
  const [reduce, setReduce] = useState(true);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceTransparencyEnabled()
      .then((value) => mounted && setReduce(value))
      .catch(() => mounted && setReduce(false));
    const subscription = AccessibilityInfo.addEventListener(
      "reduceTransparencyChanged",
      setReduce,
    );
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);
  return reduce;
}

/**
 * Liquid Glass on iOS 26 and later, with an opaque fallback for older
 * versions and for people who reduce transparency.
 */
export function GlassSurface({
  children,
  style = undefined,
  interactive = true,
  fallback = "selection",
}) {
  const { colors, scheme } = useAppTheme();
  const reduce = useReduceTransparency();
  if (reduce || !isLiquidGlassAvailable() || !isGlassEffectAPIAvailable())
    return (
      <View style={[{ backgroundColor: colors[fallback] ?? fallback }, style]}>
        {children}
      </View>
    );
  return (
    <GlassView
      glassEffectStyle="regular"
      colorScheme={scheme}
      isInteractive={interactive}
      style={style}
    >
      {children}
    </GlassView>
  );
}
