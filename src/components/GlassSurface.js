import React from "react";
import { View } from "react-native";
import { useAppTheme } from "../theme";

/** Android and web use an opaque tonal surface. */
export function GlassSurface({
  children,
  style = undefined,
  interactive = true,
  fallback = "selection",
}) {
  const { colors } = useAppTheme();
  void interactive;
  return (
    <View style={[{ backgroundColor: colors[fallback] ?? fallback }, style]}>
      {children}
    </View>
  );
}
