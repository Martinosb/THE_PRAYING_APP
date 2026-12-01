import React from "react";
import { Keyboard, View } from "react-native";
import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { day } from "./book";
import { localDate } from "./prayer-stats";
import { relativeDay, clockLabel } from "./format";
import { FormLabel } from "./form-sheet";
import { space } from "./design/tokens";
import { Button } from "./components/Button";

export function SessionDateTime({ date, time, onDateChange, onTimeChange }) {
  const today = day();
  const timeValue = new Date();
  if (time) {
    const [hours, minutes] = time.split(":").map(Number);
    timeValue.setHours(hours, minutes, 0, 0);
  }
  const dateLabel = relativeDay(date, today);
  const timeLabel = time ? clockLabel(time) : "Add a time";

  function openDate() {
    Keyboard.dismiss();
    const latest = new Date();
    latest.setHours(23, 59, 59, 999);
    DateTimePickerAndroid.open({
      value: localDate(date),
      mode: "date",
      maximumDate: latest,
      onValueChange: (_, value) => onDateChange(day(value)),
    });
  }

  function openTime() {
    Keyboard.dismiss();
    DateTimePickerAndroid.open({
      value: timeValue,
      mode: "time",
      onValueChange: (_, value) =>
        onTimeChange(
          `${String(value.getHours()).padStart(2, "0")}:${String(value.getMinutes()).padStart(2, "0")}`,
        ),
    });
  }

  return (
    <View style={{ gap: space.sm }}>
      <FormLabel>When</FormLabel>
      <View style={{ flexDirection: "row", gap: space.sm, flexWrap: "wrap" }}>
        <Button
          variant="secondary"
          size="md"
          icon="calendar"
          label={`Date, ${dateLabel}`}
          onPress={openDate}
        >
          {dateLabel}
        </Button>
        <Button
          variant="secondary"
          size="md"
          icon="timer"
          label={`Time, ${timeLabel}`}
          onPress={openTime}
        >
          {timeLabel}
        </Button>
        {!!time && (
          <Button
            variant="tertiary"
            size="md"
            label="Clear time"
            onPress={() => onTimeChange("")}
          >
            Clear
          </Button>
        )}
      </View>
    </View>
  );
}
