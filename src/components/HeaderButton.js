import React from "react";
import { GlassSurface } from "./GlassSurface";
import { IconButton } from "./IconButton";

/**
 * A round header control that sits on Liquid Glass where available.
 *
 * @param {object} props
 * @param {import("./Icon").IconName} props.icon
 * @param {string} props.label
 * @param {() => void} [props.onPress]
 * @param {boolean} [props.filled]
 * @param {string} [props.color]
 * @param {boolean} [props.disabled]
 * @param {any} [props.accessibilityState]
 * @param {string} [props.testID]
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
}) {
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
