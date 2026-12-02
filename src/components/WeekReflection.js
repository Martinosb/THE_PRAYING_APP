import React from "react";
import { View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { lastWeekSummary, shouldReflect } from "../habits/week-summary";
import { plural } from "../format";
import { radius, space } from "../design/tokens";
import { useAppTheme } from "../theme";
import { Text } from "./Text";
import { Icon } from "./Icon";
import { IconButton } from "./IconButton";

export { lastWeekSummary, shouldReflect };

/**
 * @param {object} props
 * @param {ReturnType<typeof lastWeekSummary>} props.summary
 * @param {number} props.goal
 * @param {() => void} props.onClose
 * @param {string | null} [props.insight] An AI reflection already written on Journey.
 */
export function WeekReflection({ summary, goal, onClose, insight = null }) {
  const { colors } = useAppTheme();
  const message =
    summary.days >= goal
      ? "You reached your goal. Faithful in little things."
      : summary.days >= 3
        ? "A steady week. Every prayer counted."
        : "Every prayer matters. This week is a fresh start.";
  return (
    <Animated.View
      entering={FadeIn.duration(320)}
      exiting={FadeOut.duration(200)}
      accessibilityRole="summary"
      style={{
        borderRadius: radius.lg,
        borderCurve: "continuous",
        padding: space.xl,
        gap: space.md,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.goldBright,
      }}
    >
      <View
        style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}
      >
        <Icon name="sparkle" size={16} color="gold" />
        <Text variant="overline" color="gold" style={{ flex: 1 }}>
          Your week in prayer
        </Text>
        <IconButton
          icon="close"
          label="Dismiss weekly summary"
          size={34}
          color="subtle"
          onPress={onClose}
        />
      </View>
      <Text variant="headline">{message}</Text>
      <View
        style={{ flexDirection: "row", gap: 6 }}
        accessibilityLabel={`${summary.days} of 7 days prayed`}
      >
        {summary.dots.map((prayed, index) => (
          <View
            key={index}
            style={{
              flex: 1,
              height: 8,
              borderRadius: 4,
              backgroundColor: prayed ? colors.goldBright : colors.sunken,
            }}
          />
        ))}
      </View>
      <Text variant="callout" color="muted">
        {[
          `${summary.days} of 7 days`,
          plural(summary.prayers, "prayer"),
          plural(summary.requests, "request"),
          summary.minutes ? plural(summary.minutes, "minute") : null,
          summary.answered ? `${summary.answered} answered` : null,
        ]
          .filter(Boolean)
          .join(" · ")}
      </Text>
      {!!insight && (
        <Text variant="scripture" style={{ fontSize: 16, lineHeight: 23 }}>
          {insight}
        </Text>
      )}
    </Animated.View>
  );
}
