import React from "react";
import { View } from "react-native";
import { day } from "./book";
import { daysBefore } from "./prayer-stats";
import { FormLabel } from "./form-sheet";
import { space } from "./design/tokens";
import { Chip } from "./components/Chip";
import { Field } from "./components/Field";

// Web: quick day choices, with a typed date for anything earlier.
export function SessionDateTime({ date, time, onDateChange, onTimeChange }) {
  const today = day();
  const yesterday = daysBefore(today, 1);
  const other = date !== today && date !== yesterday;
  return (
    <View style={{ gap: space.md }}>
      <View style={{ gap: space.sm }}>
        <FormLabel>When</FormLabel>
        <View style={{ flexDirection: "row", gap: space.sm, flexWrap: "wrap" }}>
          <Chip
            size="lg"
            selected={date === today}
            onPress={() => onDateChange(today)}
          >
            Today
          </Chip>
          <Chip
            size="lg"
            selected={date === yesterday}
            onPress={() => onDateChange(yesterday)}
          >
            Yesterday
          </Chip>
          <Chip
            size="lg"
            selected={other}
            onPress={() => onDateChange(daysBefore(today, 2))}
          >
            Earlier
          </Chip>
        </View>
      </View>
      {other && (
        <Field
          label="Date (YYYY-MM-DD)"
          value={date}
          onChangeText={onDateChange}
          maxLength={10}
          autoCorrect={false}
        />
      )}
      <Field
        label="Time (optional)"
        placeholder="07:30"
        value={time}
        onChangeText={onTimeChange}
        maxLength={5}
      />
    </View>
  );
}
