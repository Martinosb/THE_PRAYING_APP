import React from "react";
import { Platform, Switch } from "react-native";
import { haptic } from "../motion/haptics";
import { useAppTheme } from "../theme";

export type ToggleProps = {
  value: boolean;
  onChange: (value: boolean) => void;
  label: string;
  disabled?: boolean;
  testID?: string;
};

/**
 * The app's switch: accent track, a light thumb on every platform, and a
 * selection haptic on change.
 */
export function Toggle({
  value,
  onChange,
  label,
  disabled = false,
  testID = undefined,
}: ToggleProps) {
  const { colors } = useAppTheme();
  // React Native Web colours the active thumb with its own prop.
  const web = Platform.OS === "web" ? { activeThumbColor: colors.raised } : {};
  return (
    <Switch
      accessibilityLabel={label}
      value={value}
      disabled={disabled}
      testID={testID}
      onValueChange={(next) => {
        haptic.select();
        onChange(next);
      }}
      trackColor={{ true: colors.accent, false: colors.outline }}
      thumbColor={Platform.OS === "ios" ? undefined : colors.raised}
      {...(web as any)}
    />
  );
}
