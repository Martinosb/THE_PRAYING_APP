import React, { useState } from "react";
import { TextInput } from "react-native";
import { fonts, radius, space } from "../design/tokens";
import { useAppTheme } from "../theme";

/** Web: a small "HH:MM" field that commits valid times. */
export function TimeField({ value, onChange, label = "Time" }) {
  const { colors } = useAppTheme();
  const [draft, setDraft] = useState(value);
  return (
    <TextInput
      accessibilityLabel={label}
      value={draft}
      maxLength={5}
      onChangeText={(text) => {
        setDraft(text);
        if (/^([01]\d|2[0-3]):[0-5]\d$/.test(text)) onChange(text);
      }}
      style={{
        width: 86,
        minHeight: 38,
        paddingHorizontal: space.md,
        borderRadius: radius.sm,
        borderWidth: 1,
        borderColor: colors.outline,
        color: colors.text,
        backgroundColor: colors.surface,
        fontFamily: fonts.sansMedium,
        fontSize: 16,
        textAlign: "center",
      }}
    />
  );
}
