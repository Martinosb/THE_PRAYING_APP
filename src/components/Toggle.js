import React from "react";
import { Platform, Switch } from "react-native";
import { haptic } from "../motion/haptics";
import { useAppTheme } from "../theme";

/**
 * The app's switch: accent track, a light thumb on every platform, and a
 * selection haptic on change.
 *
 * @param {object} props
 * @param {boolean} props.value
 * @param {(value: boolean) => void} props.onChange
 * @param {string} props.label
 */
export function Toggle({ value, onChange, label }) {
  const { colors } = useAppTheme();
  // React Native Web colours the active thumb with its own prop.
  const web = Platform.OS === "web" ? { activeThumbColor: colors.raised } : {};
  return (
    <Switch
      accessibilityLabel={label}
      value={value}
      onValueChange={(next) => {
        haptic.select();
        onChange(next);
      }}
      trackColor={{ true: colors.accent, false: colors.outline }}
      thumbColor={Platform.OS === "ios" ? undefined : colors.raised}
      {
        /** @type {any} */ ...(web)
      }
    />
  );
}
