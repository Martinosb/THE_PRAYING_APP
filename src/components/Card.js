import React from "react";
import { View } from "react-native";
import { elevation, radius, space } from "../design/tokens";
import { useAppTheme } from "../theme";

/**
 * A surface that lifts content off the page.
 *
 * @param {object} props
 * @param {React.ReactNode} props.children
 * @param {0 | 1 | 2 | 3} [props.level]
 * @param {"surface" | "featured" | "sunken" | "gold"} [props.tone]
 * @param {number} [props.padding]
 * @param {any} [props.style]
 * @param {any} [props.rest]
 */
export function Card({
  children,
  level = 1,
  tone = "surface",
  padding = space.xl,
  style = undefined,
  ...rest
}) {
  const { colors, scheme } = useAppTheme();
  const background = {
    surface: colors.surface,
    featured: colors.featured,
    sunken: colors.sunken,
    gold: colors.goldSoft,
  }[tone];
  return (
    <View
      {...rest}
      style={[
        {
          backgroundColor: background,
          borderRadius: radius.lg,
          borderCurve: "continuous",
          padding,
          borderWidth: tone === "surface" ? 1 : 0,
          borderColor: colors.divider,
        },
        elevation(tone === "sunken" ? 0 : level, colors, scheme),
        style,
      ]}
    >
      {children}
    </View>
  );
}
