import React from "react";
import { View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { space } from "../design/tokens";
import { useAppTheme } from "../theme";
import { ArchMark } from "./ArchMark";
import { Button } from "./Button";
import { Icon } from "./Icon";
import { Text } from "./Text";

/**
 * @param {object} props
 * @param {string} props.title
 * @param {string} [props.body]
 * @param {import("./Icon").IconName} [props.icon] Shown instead of the arch mark.
 * @param {string} [props.action]
 * @param {import("./Icon").IconName} [props.actionIcon]
 * @param {() => void} [props.onAction]
 * @param {boolean} [props.compact]
 */
export function EmptyState({
  title,
  body = undefined,
  icon = undefined,
  action = undefined,
  actionIcon = undefined,
  onAction = undefined,
  compact = false,
}) {
  const { colors } = useAppTheme();
  return (
    <Animated.View
      entering={FadeIn.duration(320)}
      style={{
        alignItems: "center",
        paddingVertical: compact ? space.xxl : space.huge,
        paddingHorizontal: space.xl,
        gap: space.md,
      }}
    >
      {icon ? (
        <View
          style={{
            width: 64,
            height: 64,
            borderRadius: 32,
            backgroundColor: colors.selection,
            alignItems: "center",
            justifyContent: "center",
            marginBottom: space.xs,
          }}
        >
          <Icon name={icon} size={28} color="muted" />
        </View>
      ) : (
        <ArchMark
          size={compact ? 56 : 76}
          color="strongOutline"
          light="gold"
          draw
          strokeWidth={2.6}
        />
      )}
      <Text variant="headline" align="center">
        {title}
      </Text>
      {!!body && (
        <Text
          variant="callout"
          color="muted"
          align="center"
          style={{ maxWidth: 320 }}
        >
          {body}
        </Text>
      )}
      {!!action && (
        <Button
          icon={actionIcon}
          onPress={onAction}
          size="md"
          style={{ marginTop: space.sm, alignSelf: "center" }}
        >
          {action}
        </Button>
      )}
    </Animated.View>
  );
}
