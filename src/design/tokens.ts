import { Easing } from "react-native-reanimated";

// Spacing follows a 4-point grid.
export const space = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
  giant: 56,
};

// The page gutter used on every screen.
export const gutter = 20;
export const maxContentWidth = 640;

export const radius = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  pill: 999,
};

// Fonts are registered under these names in src/design/fonts.js.
export const fonts = {
  serif: "Newsreader_500Medium",
  serifRegular: "Newsreader_400Regular",
  serifItalic: "Newsreader_400Regular_Italic",
  serifSemibold: "Newsreader_600SemiBold",
  sans: "Inter_400Regular",
  sansMedium: "Inter_500Medium",
  sansSemibold: "Inter_600SemiBold",
  sansBold: "Inter_700Bold",
};

// One type ramp for the whole app. Each variant names its own family, so
// weights render the same on every platform instead of being synthesised.
export const type = {
  hero: {
    fontFamily: fonts.serif,
    fontSize: 44,
    lineHeight: 50,
    letterSpacing: -0.6,
  },
  display: {
    fontFamily: fonts.serif,
    fontSize: 36,
    lineHeight: 42,
    letterSpacing: -0.4,
  },
  title: {
    fontFamily: fonts.serif,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.2,
  },
  headline: {
    fontFamily: fonts.serif,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.1,
  },
  scripture: { fontFamily: fonts.serifItalic, fontSize: 19, lineHeight: 28 },
  bodyLarge: { fontFamily: fonts.sans, fontSize: 17, lineHeight: 26 },
  body: { fontFamily: fonts.sans, fontSize: 16, lineHeight: 24 },
  bodyStrong: { fontFamily: fonts.sansSemibold, fontSize: 16, lineHeight: 22 },
  label: { fontFamily: fonts.sansSemibold, fontSize: 15, lineHeight: 20 },
  callout: { fontFamily: fonts.sans, fontSize: 15, lineHeight: 21 },
  caption: { fontFamily: fonts.sans, fontSize: 13, lineHeight: 18 },
  captionStrong: {
    fontFamily: fonts.sansSemibold,
    fontSize: 13,
    lineHeight: 18,
  },
  overline: {
    fontFamily: fonts.sansBold,
    fontSize: 11.5,
    lineHeight: 16,
    letterSpacing: 1.3,
    textTransform: "uppercase",
  },
  numeral: {
    fontFamily: fonts.serif,
    fontSize: 32,
    lineHeight: 36,
    letterSpacing: -0.4,
  },
};

// Motion vocabulary. Springs describe how things feel; durations are only
// used for fades and colour changes.
export const duration = {
  instant: 90,
  quick: 160,
  base: 240,
  slow: 380,
  gentle: 560,
};

export const springs = {
  press: { duration: 180, dampingRatio: 1 },
  snappy: { duration: 360, dampingRatio: 0.86 },
  gentle: { duration: 520, dampingRatio: 1 },
  bouncy: { duration: 620, dampingRatio: 0.62 },
  settle: { duration: 700, dampingRatio: 0.78 },
};

export const easing = {
  standard: Easing.bezier(0.2, 0, 0, 1),
  enter: Easing.bezier(0.05, 0.7, 0.1, 1),
  exit: Easing.bezier(0.3, 0, 0.8, 0.15),
};

/** Soft, palette-tinted elevation. Dark mode leans on lighter surfaces. */
export function elevation(level, colors, scheme) {
  if (level <= 0) return {};
  if (scheme === "dark")
    return {
      boxShadow:
        level === 1
          ? "0 1px 0 rgba(255,255,255,0.03) inset"
          : `0 ${level * 6}px ${level * 14}px ${colors.shadow}`,
    };
  const shadows = {
    1: `0 1px 2px ${colors.shadow}, 0 1px 1px rgba(25,60,51,0.04)`,
    2: `0 6px 18px ${colors.shadow}, 0 1px 3px rgba(25,60,51,0.06)`,
    3: `0 16px 40px ${colors.shadow}, 0 2px 6px rgba(25,60,51,0.08)`,
  };
  return { boxShadow: shadows[Math.min(level, 3)] };
}

export const hitSlop = { top: 8, bottom: 8, left: 8, right: 8 };
