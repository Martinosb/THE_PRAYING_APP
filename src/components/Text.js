import React from "react";
import { StyleSheet, Text as NativeText } from "react-native";
import { fonts, type } from "../design/tokens";
import { useAppTheme } from "../theme";

const sansByWeight = {
  normal: fonts.sans,
  100: fonts.sans,
  200: fonts.sans,
  300: fonts.sans,
  400: fonts.sans,
  500: fonts.sansMedium,
  600: fonts.sansSemibold,
  bold: fonts.sansBold,
  700: fonts.sansBold,
  800: fonts.sansBold,
  900: fonts.sansBold,
};
const serifByWeight = {
  normal: fonts.serifRegular,
  400: fonts.serifRegular,
  500: fonts.serif,
  600: fonts.serifSemibold,
  bold: fonts.serifSemibold,
  700: fonts.serifSemibold,
};

// Big display text gets a lower ceiling so Dynamic Type stays readable
// without pushing whole screens off the edge.
const scaleCeiling = {
  hero: 1.25,
  display: 1.3,
  title: 1.4,
  numeral: 1.3,
  headline: 1.6,
};

/**
 * Resolve `fontWeight` to a concrete font file. Static font files cannot be
 * bolded by the platform without looking smeared, so the weight picks the
 * family instead.
 */
function resolveFamily(style) {
  const flat = StyleSheet.flatten(style) || {};
  if (!flat.fontWeight) return flat;
  const family = flat.fontFamily || fonts.sans;
  const serif = family.startsWith("Newsreader");
  if (family.includes("Italic")) {
    const { fontWeight, ...rest } = flat;
    return rest;
  }
  const map = serif ? serifByWeight : sansByWeight;
  const { fontWeight, ...rest } = flat;
  return { ...rest, fontFamily: map[fontWeight] || family };
}

/**
 * @typedef {import("react-native").TextProps & {
 *   variant?: keyof typeof type,
 *   color?: string,
 *   align?: "left" | "center" | "right",
 *   style?: any,
 *   children?: React.ReactNode,
 * }} AppTextProps
 */

/** @param {AppTextProps} props */
export function Text({
  variant = "body",
  color = "text",
  align = undefined,
  style = undefined,
  children = undefined,
  ...rest
}) {
  const { colors } = useAppTheme();
  const tone = colors[color] ?? color;
  return (
    <NativeText
      maxFontSizeMultiplier={scaleCeiling[variant] ?? 2}
      {...rest}
      style={resolveFamily([
        type[variant],
        { color: tone },
        align && { textAlign: align },
        style,
      ])}
    >
      {children}
    </NativeText>
  );
}
