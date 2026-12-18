import React from "react";
import { View } from "react-native";
import { space } from "../design/tokens";
import { Button } from "./Button";
import { Text } from "./Text";

export type SectionHeaderProps = {
  title: string;
  subtitle?: string;
  action?: string;
  actionLabel?: string;
  actionIcon?: import("./Icon").IconName;
  onAction?: () => void;
  variant?: "headline" | "overline";
  style?: any;
};

export function SectionHeader({
  title,
  subtitle = undefined,
  action = undefined,
  actionLabel = undefined,
  actionIcon = undefined,
  onAction = undefined,
  variant = "headline",
  style = undefined,
}: SectionHeaderProps) {
  return (
    <View
      style={[
        {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: space.md,
          minHeight: variant === "overline" ? 32 : 40,
        },
        style,
      ]}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text
          accessibilityRole="header"
          variant={variant}
          color={variant === "overline" ? "muted" : "text"}
        >
          {title}
        </Text>
        {!!subtitle && (
          <Text variant="caption" color="muted">
            {subtitle}
          </Text>
        )}
      </View>
      {!!action && (
        <Button
          variant="tertiary"
          size="sm"
          icon={actionIcon}
          label={actionLabel}
          onPress={onAction}
        >
          {action}
        </Button>
      )}
    </View>
  );
}
