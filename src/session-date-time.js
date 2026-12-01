import React from "react";
import { Field } from "./ui";

export function SessionDateTime({ date, time, onDateChange, onTimeChange }) {
  return (
    <>
      <Field
        label="Date (YYYY-MM-DD)"
        value={date}
        onChangeText={onDateChange}
        maxLength={10}
        autoCorrect={false}
      />
      <Field
        label="Time (24-hour, optional)"
        placeholder="07:30"
        value={time}
        onChangeText={onTimeChange}
        maxLength={5}
      />
    </>
  );
}
