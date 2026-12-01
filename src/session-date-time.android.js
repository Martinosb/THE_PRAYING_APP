import React from "react";
import { Keyboard, View } from "react-native";
import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { day } from "./book";
import { formatPrayerDate, localDate } from "./prayer-stats";
import { Button, T, useUI } from "./ui";

export function SessionDateTime({ date, time, onDateChange, onTimeChange }) {
  const { c, s } = useUI();
  const dateLabel = formatPrayerDate(date);
  const timeValue = new Date();
  if (time) {
    const [hours, minutes] = time.split(":").map(Number);
    timeValue.setHours(hours, minutes, 0, 0);
  }

  const timeLabel = time
    ? timeValue.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
    : "Add time";

  function openDate() {
    Keyboard.dismiss();
    const latestDate = new Date();
    latestDate.setHours(23, 59, 59, 999);
    DateTimePickerAndroid.open({
      value: localDate(date),
      mode: "date",
      maximumDate: latestDate,
      onValueChange: (_, value) => onDateChange(day(value)),
    });
  }

  function openTime() {
    Keyboard.dismiss();
    DateTimePickerAndroid.open({
      value: timeValue,
      mode: "time",
      onValueChange: (_, value) => {
        const hours = String(value.getHours()).padStart(2, "0");
        const minutes = String(value.getMinutes()).padStart(2, "0");
        onTimeChange(hours + ":" + minutes);
      },
    });
  }

  return (
    <>
      <View style={{ gap: 6 }}>
        <T style={{ fontWeight: "600", color: c.text }}>Date</T>
        <Button quiet label={`Date, ${dateLabel}`} onPress={openDate}>
          {dateLabel}
        </Button>
      </View>
      <View style={{ gap: 6 }}>
        <T style={{ fontWeight: "600", color: c.text }}>Time (optional)</T>
        <View style={s.wrap}>
          <View style={{ flex: 1 }}>
            <Button quiet label={`Time, ${timeLabel}`} onPress={openTime}>
              {timeLabel}
            </Button>
          </View>
          {!!time && (
            <Button quiet label="Clear time" onPress={() => onTimeChange("")}>
              Clear
            </Button>
          )}
        </View>
      </View>
    </>
  );
}
