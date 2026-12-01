import React from "react";
import { View } from "react-native";
import { space } from "../design/tokens";
import { Button } from "./Button";
import { Text } from "./Text";

/**
 * @param {object} props
 * @param {string} props.title
 * @param {string} [props.subtitle]
 * @param {string} [props.action]
 * @param {string} [props.actionLabel]
 * @param {import("./Icon").IconName} [props.actionIcon]
 * @param {() => void} [props.onAction]
 * @param {"headline" | "overline"} [props.variant]
 * @param {any} [props.style]
 */
export function SectionHeader({
  title,
  subtitle = undefined,
  action = undefined,
  actionLabel = undefined,
  actionIcon = undefined,
  onAction = undefined,
  variant = "headline",
  style = undefined,
}) {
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
