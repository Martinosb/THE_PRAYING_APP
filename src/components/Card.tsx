import React from "react";
import { View } from "react-native";
import { elevation, radius, space } from "../design/tokens";
import { useAppTheme } from "../theme";

export type CardProps = {
  children: React.ReactNode;
  level?: 0 | 1 | 2 | 3;
  tone?: "surface" | "featured" | "sunken" | "gold";
  padding?: number;
  style?: any;
  rest?: any;
};

/**
 * A surface that lifts content off the page.
 */
export function Card({
  children,
  level = 1,
  tone = "surface",
  padding = space.xl,
  style = undefined,
  ...rest
}: CardProps) {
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
