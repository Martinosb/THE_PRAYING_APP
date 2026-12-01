import React from "react";
import { Switch, View } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { day } from "./book";
import { localDate } from "./prayer-stats";
import { space } from "./design/tokens";
import { haptic } from "./motion/haptics";
import { useAppTheme } from "./theme";
import { Text } from "./components/Text";

function asLocalTime(value) {
  return `${String(value.getHours()).padStart(2, "0")}:${String(value.getMinutes()).padStart(2, "0")}`;
}

export function SessionDateTime({ date, time, onDateChange, onTimeChange }) {
  const { colors, scheme } = useAppTheme();
  const latest = new Date();
  latest.setHours(23, 59, 59, 999);
  const timeValue = new Date();
  if (time) {
    const [hours, minutes] = time.split(":").map(Number);
    timeValue.setHours(hours, minutes, 0, 0);
  }
  const row = {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 54,
    gap: space.md,
  };
  return (
    <View
      style={{
        borderRadius: 14,
        backgroundColor: colors.canvas,
        paddingHorizontal: space.lg,
      }}
    >
      <View style={/** @type {any} */ (row)}>
        <Text variant="bodyStrong">Date</Text>
        <DateTimePicker
          accessibilityLabel="Date"
          mode="date"
          display="compact"
          value={localDate(date)}
          maximumDate={latest}
          themeVariant={scheme}
          accentColor={colors.accent}
          onValueChange={(_, value) => onDateChange(day(value))}
        />
      </View>
      <View
        style={[
          /** @type {any} */ (row),
          { borderTopWidth: 1, borderTopColor: colors.divider },
        ]}
      >
        <Text variant="bodyStrong">Include a time</Text>
        <Switch
          accessibilityLabel="Include a time"
          value={!!time}
          trackColor={{ true: colors.accent, false: colors.outline }}
          onValueChange={(enabled) => {
            haptic.select();
            onTimeChange(enabled ? asLocalTime(new Date()) : "");
          }}
        />
      </View>
      {!!time && (
        <View
          style={[
            /** @type {any} */ (row),
            { borderTopWidth: 1, borderTopColor: colors.divider },
          ]}
        >
          <Text variant="bodyStrong">Time</Text>
          <DateTimePicker
            accessibilityLabel="Time"
            mode="time"
            display="compact"
            value={timeValue}
            themeVariant={scheme}
            accentColor={colors.accent}
            onValueChange={(_, value) => onTimeChange(asLocalTime(value))}
          />
        </View>
      )}
    </View>
  );
}
