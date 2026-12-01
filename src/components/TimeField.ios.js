import React from "react";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useAppTheme } from "../theme";

function toDate(time) {
  const [hours, minutes] = (time || "07:00").split(":").map(Number);
  const value = new Date();
  value.setHours(hours, minutes, 0, 0);
  return value;
}

/** A compact native time picker. `value` and `onChange` use "HH:MM". */
export function TimeField({ value, onChange, label = "Time" }) {
  const { colors, scheme } = useAppTheme();
  return (
    <DateTimePicker
      accessibilityLabel={label}
      mode="time"
      display="compact"
      value={toDate(value)}
      themeVariant={scheme}
      accentColor={colors.accent}
      onValueChange={(_, date) =>
        onChange(
          `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`,
        )
      }
    />
  );
}
