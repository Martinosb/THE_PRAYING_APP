import React from "react";
import { GlassSurface } from "./GlassSurface";
import { IconButton } from "./IconButton";

export type HeaderButtonProps = {
  icon: import("./Icon").IconName;
  label: string;
  onPress?: () => void;
  filled?: boolean;
  color?: string;
  disabled?: boolean;
  accessibilityState?: any;
  testID?: string;
};

/**
 * A round header control that sits on Liquid Glass where available.
 */
export function HeaderButton({
  icon,
  label,
  onPress = undefined,
  filled = false,
  color = undefined,
  disabled = false,
  accessibilityState = undefined,
  testID = undefined,
}: HeaderButtonProps) {
  return (
    <GlassSurface style={{ borderRadius: 22 }} fallback="selection">
      <IconButton
        testID={testID}
        icon={icon}
        label={label}
        onPress={onPress}
        filled={filled}
        color={color}
        disabled={disabled}
        accessibilityState={accessibilityState}
        size={44}
      />
    </GlassSurface>
  );
}
