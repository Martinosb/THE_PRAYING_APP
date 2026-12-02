import React from "react";
import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { clockLabel } from "../format";
import { Button } from "./Button";

function toDate(time) {
  const [hours, minutes] = (time || "07:00").split(":").map(Number);
  const value = new Date();
  value.setHours(hours, minutes, 0, 0);
  return value;
}

/** Opens the system time dialog. `value` and `onChange` use "HH:MM". */
export function TimeField({ value, onChange, label = "Time" }) {
  return (
    <Button
      variant="secondary"
      size="sm"
      label={`${label}, ${clockLabel(value)}`}
      onPress={() =>
        DateTimePickerAndroid.open({
          value: toDate(value),
          mode: "time",
          onValueChange: (_, date) =>
            onChange(
              `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`,
            ),
        })
      }
    >
      {clockLabel(value)}
    </Button>
  );
}
