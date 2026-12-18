import React from "react";
import { hitSlop } from "../design/tokens";
import { useAppTheme } from "../theme";
import { Icon } from "./Icon";
import { PressableScale } from "./PressableScale";

export type IconButtonProps = {
  icon: import("./Icon").IconName;
  label: string;
  onPress?: () => void;
  variant?: "plain" | "tonal" | "filled" | "outline" | "onFeatured";
  size?: number;
  /** Use the filled glyph. */
  filled?: boolean;
  color?: string;
  disabled?: boolean;
  haptic?: any;
  style?: any;
  accessibilityState?: any;
  testID?: string;
};

/**
 * A round, icon-only button. Always give it an accessibility label.
 */
export function IconButton({
  icon,
  label,
  onPress = undefined,
  variant = "plain",
  size = 44,
  filled = false,
  color = undefined,
  disabled = false,
  haptic = "tap",
  style = undefined,
  accessibilityState = undefined,
  testID = undefined,
}: IconButtonProps) {
  const { colors } = useAppTheme();
  const palette = {
    plain: {
      bg: "transparent",
      pressed: colors.pressed,
      border: "transparent",
      fg: colors.text,
    },
    tonal: {
      bg: colors.selection,
      pressed: colors.accentSoft,
      border: "transparent",
      fg: colors.text,
    },
    filled: {
      bg: colors.accent,
      pressed: colors.accent,
      border: colors.accent,
      fg: colors.onAccent,
    },
    outline: {
      bg: colors.surface,
      pressed: colors.pressed,
      border: colors.divider,
      fg: colors.text,
    },
    onFeatured: {
      bg: "rgba(255,255,255,0.08)",
      pressed: "rgba(255,255,255,0.16)",
      border: colors.featuredOutline,
      fg: colors.onFeatured,
    },
  }[variant];
  return (
    <PressableScale
      testID={testID}
      accessibilityLabel={label}
      accessibilityState={accessibilityState}
      onPress={onPress}
      disabled={disabled}
      haptic={haptic}
      scaleTo={0.92}
      hitSlop={size < 44 ? hitSlop : undefined}
      style={({ pressed }) => [
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: pressed ? palette.pressed : palette.bg,
          borderWidth:
            variant === "outline" || variant === "onFeatured" ? 1 : 0,
          borderColor: palette.border,
        },
        style,
      ]}
    >
      <Icon
        name={icon}
        size={Math.round(size * 0.48)}
        color={color ?? palette.fg}
        filled={filled}
        weight="semibold"
      />
    </PressableScale>
  );
}
