import React from "react";
import { View } from "react-native";
import { radius, space } from "../design/tokens";
import { useAppTheme } from "../theme";
import { Icon } from "./Icon";
import { PressableScale } from "./PressableScale";
import { Text } from "./Text";

export type ChipProps = {
  children: React.ReactNode;
  selected?: boolean;
  onPress?: () => void;
  /** A category colour shown before the label. */
  dot?: string;
  icon?: import("./Icon").IconName;
  label?: string;
  radio?: boolean;
  size?: "md" | "lg";
  style?: any;
  testID?: string;
};

/**
 * A compact, selectable pill used for filters and quick choices.
 */
export function Chip({
  children,
  selected = false,
  onPress = undefined,
  dot = undefined,
  icon = undefined,
  label = undefined,
  radio = false,
  size = "md",
  style = undefined,
  testID = undefined,
}: ChipProps) {
  const { colors } = useAppTheme();
  const height = size === "lg" ? 44 : 36;
  return (
    <PressableScale
      testID={testID}
      accessibilityRole={radio ? "radio" : "button"}
      accessibilityLabel={label}
      accessibilityState={radio ? { checked: selected } : { selected }}
      aria-checked={radio ? selected : undefined}
      onPress={onPress}
      haptic="select"
      scaleTo={0.95}
      hitSlop={{ top: 4, bottom: 4 }}
      style={({ pressed }) => [
        {
          minHeight: height,
          paddingHorizontal: dot || icon ? space.md : space.lg,
          borderRadius: radius.pill,
          borderWidth: 1,
          flexDirection: "row",
          alignItems: "center",
          gap: space.sm - 1,
          backgroundColor: selected
            ? colors.accent
            : pressed
              ? colors.pressed
              : colors.surface,
          borderColor: selected ? colors.accent : colors.outline,
        },
        style,
      ]}
    >
      {dot && (
        <View
          style={{
            width: 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: dot,
            borderWidth: selected ? 1 : 0,
            borderColor: colors.onAccent,
          }}
        />
      )}
      {icon && (
        <Icon
          name={icon}
          size={16}
          color={selected ? "onAccent" : "muted"}
          weight="semibold"
        />
      )}
      <Text
        variant={size === "lg" ? "label" : "captionStrong"}
        color={selected ? "onAccent" : "text"}
        numberOfLines={1}
      >
        {children}
      </Text>
    </PressableScale>
  );
}
