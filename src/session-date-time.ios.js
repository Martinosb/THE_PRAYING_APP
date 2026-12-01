import React from "react";
import { Switch, View } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { day } from "./book";
import { localDate } from "./prayer-stats";
import { T, useUI } from "./ui";

function asLocalTime(value) {
  const hours = String(value.getHours()).padStart(2, "0");
  const minutes = String(value.getMinutes()).padStart(2, "0");
  return hours + ":" + minutes;
}

export function SessionDateTime({ date, time, onDateChange, onTimeChange }) {
  const { c, s, scheme } = useUI();
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  const timeValue = new Date();
  if (time) {
    const [hours, minutes] = time.split(":").map(Number);
    timeValue.setHours(hours, minutes, 0, 0);
  }

  return (
    <View
      style={{ borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.divider }}
    >
      <View style={[s.row, { minHeight: 52, justifyContent: "space-between" }]}>
        <T style={{ flex: 1, fontWeight: "600", color: c.text }}>Date</T>
        <DateTimePicker
          accessibilityLabel="Date"
          mode="date"
          display="compact"
          value={localDate(date)}
          maximumDate={today}
          themeVariant={scheme}
          onValueChange={(_, value) => onDateChange(day(value))}
          style={{ minHeight: 44, maxWidth: "100%" }}
        />
      </View>
      <View
        style={[
          s.row,
          {
            minHeight: 52,
            justifyContent: "space-between",
            borderTopWidth: 1,
            borderColor: c.divider,
          },
        ]}
      >
        <T style={{ flex: 1, fontWeight: "600", color: c.text }}>
          Time (optional)
        </T>
        <Switch
          accessibilityLabel="Include time"
          value={!!time}
          onValueChange={(enabled) =>
            onTimeChange(enabled ? asLocalTime(new Date()) : "")
          }
        />
      </View>
      {!!time && (
        <View
          style={{
            minHeight: 48,
            justifyContent: "center",
            alignItems: "flex-end",
          }}
        >
          <DateTimePicker
            accessibilityLabel="Time"
            mode="time"
            display="compact"
            value={timeValue}
            themeVariant={scheme}
            onValueChange={(_, value) => onTimeChange(asLocalTime(value))}
            style={{ minHeight: 44, maxWidth: "100%" }}
          />
        </View>
      )}
    </View>
  );
}
