import React from "react";
import { View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { daysAfter, weekStart } from "../habits/streak";
import { daysBefore, localDate } from "../prayer-stats";
import { plural } from "../format";
import { radius, space } from "../design/tokens";
import { useAppTheme } from "../theme";
import { Text } from "./Text";
import { Icon } from "./Icon";
import { IconButton } from "./IconButton";

/** Last week, Monday to Sunday, in numbers. */
export function lastWeekSummary(book, today) {
  const start = daysBefore(weekStart(today), 7);
  const end = daysAfter(start, 6);
  const logs = book.logs.filter(
    (log) => log.prayed_on >= start && log.prayed_on <= end,
  );
  const days = new Set(logs.map((log) => log.prayed_on));
  const answered = book.requests.filter((item) => {
    const date = item.answered_at?.slice(0, 10);
    return item.status === "answered" && date && date >= start && date <= end;
  });
  return {
    start,
    days: days.size,
    prayers: logs.length,
    requests: new Set(logs.map((log) => log.request_id)).size,
    minutes: logs.reduce(
      (sum, log) => sum + (log.duration_minutes > 0 ? log.duration_minutes : 0),
      0,
    ),
    answered: answered.length,
    dots: Array.from({ length: 7 }, (_, index) =>
      days.has(daysAfter(start, index)),
    ),
  };
}

/** Show early in the week, once, when last week had any prayer at all. */
export function shouldReflect(book, today, seenWeek) {
  const weekday = (localDate(today).getDay() + 6) % 7;
  if (weekday > 2 || seenWeek === weekStart(today)) return false;
  return lastWeekSummary(book, today).prayers > 0;
}

/**
 * @param {object} props
 * @param {ReturnType<typeof lastWeekSummary>} props.summary
 * @param {number} props.goal
 * @param {() => void} props.onClose
 */
export function WeekReflection({ summary, goal, onClose }) {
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
    </Animated.View>
  );
}
