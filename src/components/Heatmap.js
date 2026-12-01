import React from "react";
import { View } from "react-native";
import { daysAfter, weekStart } from "../habits/streak";
import { daysBefore, localDate } from "../prayer-stats";
import { space } from "../design/tokens";
import { useAppTheme } from "../theme";
import { Text } from "./Text";

/**
 * Sixteen weeks of prayer, a column per week, darker on fuller days.
 *
 * @param {object} props
 * @param {Map<string, number>} props.counts Prayers per day.
 * @param {string} props.today
 * @param {number} [props.weeks]
 */
export function Heatmap({ counts, today, weeks = 16 }) {
  const { colors, scheme } = useAppTheme();
  const start = daysBefore(weekStart(today), (weeks - 1) * 7);
  const columns = Array.from({ length: weeks }, (_, week) =>
    Array.from({ length: 7 }, (_, weekday) =>
      daysAfter(start, week * 7 + weekday),
    ),
  );
  const shades =
    scheme === "dark"
      ? [
          "rgba(232,201,146,0.25)",
          "rgba(232,201,146,0.5)",
          "rgba(232,201,146,0.75)",
          colors.goldBright,
        ]
      : ["#E9DDBF", "#D9BD80", "#C2973E", "#8E6418"];
  const shade = (count) =>
    count >= 4 ? shades[3] : shades[Math.max(0, count - 1)];
  const total = [...counts.entries()].filter(
    ([date, count]) => date >= start && date <= today && count > 0,
  ).length;

  const monthLabels = columns.map((column, index) => {
    const first = localDate(column[0]);
    const previous = index ? localDate(columns[index - 1][0]) : null;
    return !previous || previous.getMonth() !== first.getMonth()
      ? first.toLocaleDateString(undefined, { month: "short" })
      : "";
  });

  return (
    <View
      accessible
      accessibilityLabel={`Prayer calendar for the last ${weeks} weeks. You prayed on ${total} days.`}
      style={{ gap: space.xs }}
    >
      <View style={{ flexDirection: "row", gap: 3 }}>
        {monthLabels.map((label, index) => (
          <View
            key={index}
            style={{ flex: 1, overflow: "visible", height: 14 }}
          >
            {!!label && (
              <Text
                variant="caption"
                color="subtle"
                style={{
                  fontSize: 10,
                  lineHeight: 14,
                  position: "absolute",
                  left: 0,
                  width: 48,
                }}
              >
                {label}
              </Text>
            )}
          </View>
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: 3 }}>
        {columns.map((column, index) => (
          <View key={index} style={{ flex: 1, gap: 3 }}>
            {column.map((date) => {
              const count = counts.get(date) ?? 0;
              const future = date > today;
              return (
                <View
                  key={date}
                  style={{
                    aspectRatio: 1,
                    borderRadius: 3,
                    backgroundColor: future
                      ? "transparent"
                      : count
                        ? shade(count)
                        : colors.sunken,
                    borderWidth: date === today ? 1.5 : 0,
                    borderColor: colors.accent,
                  }}
                />
              );
            })}
          </View>
        ))}
      </View>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "flex-end",
          gap: 4,
          marginTop: space.xs,
        }}
      >
        <Text
          variant="caption"
          color="subtle"
          style={{ fontSize: 11, marginRight: 2 }}
        >
          Less
        </Text>
        {[colors.sunken, ...shades].map((value) => (
          <View
            key={value}
            style={{
              width: 10,
              height: 10,
              borderRadius: 2,
              backgroundColor: value,
            }}
          />
        ))}
        <Text
          variant="caption"
          color="subtle"
          style={{ fontSize: 11, marginLeft: 2 }}
        >
          More
        </Text>
      </View>
    </View>
  );
}
