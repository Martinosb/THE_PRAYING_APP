import React, { useState } from "react";
import {
  Text,
  View,
  Pressable,
  TextInput,
  Platform,
  StyleSheet,
} from "react-native";
import { palettes, useAppTheme } from "./theme";

export const serif = Platform.select({
  ios: "Georgia",
  android: "serif",
  default: "Georgia",
});

const createStyles = (c) =>
  StyleSheet.create({
    body: { flex: 1, backgroundColor: c.canvas },
    page: {
      padding: 22,
      paddingBottom: 40,
      gap: 18,
      width: "100%",
      maxWidth: 650,
      alignSelf: "center",
    },
    title: { fontFamily: serif, fontSize: 42, lineHeight: 51, color: c.text },
    heading: { fontFamily: serif, fontSize: 26, lineHeight: 34, color: c.text },
    copy: { fontSize: 16, lineHeight: 24, color: c.muted },
    kicker: {
      fontSize: 12,
      fontWeight: "700",
      letterSpacing: 1.4,
      color: c.muted,
    },
    row: { flexDirection: "row", alignItems: "center", gap: 10 },
    wrap: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
    card: {
      backgroundColor: c.featured,
      borderRadius: 20,
      padding: 22,
      gap: 16,
    },
    rule: { height: 1, backgroundColor: c.divider },
  });
const styles = {
  light: createStyles(palettes.light),
  dark: createStyles(palettes.dark),
};

export function useUI() {
  const theme = useAppTheme();
  return { ...theme, c: theme.colors, s: styles[theme.scheme] };
}

export function T({ children, style = undefined, ...props }) {
  const { s } = useUI();
  return (
    <Text {...props} style={[s.copy, style]}>
      {children}
    </Text>
  );
}

export function Button({
  children,
  onPress,
  quiet = false,
  selected = false,
  disabled = false,
  label = undefined,
  radio = false,
  featured = false,
}) {
  const { c } = useUI();
  const action = featured ? c.featuredAction : c.accent;
  const actionText = featured ? c.featuredActionText : c.onAccent;
  return (
    <Pressable
      accessibilityRole={radio ? "radio" : "button"}
      accessibilityLabel={label}
      aria-checked={radio ? selected : undefined}
      accessibilityState={
        radio ? { disabled, checked: selected } : { disabled, selected }
      }
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 48,
        justifyContent: "center",
        alignItems: "center",
        borderWidth: 1,
        borderColor: quiet && !selected ? c.outline : action,
        borderRadius: 12,
        paddingHorizontal: 15,
        paddingVertical: 10,
        backgroundColor: quiet
          ? selected || pressed
            ? c.selection
            : c.surface
          : action,
        opacity: disabled ? 0.55 : pressed && !quiet ? 0.84 : 1,
      })}
    >
      <T
        style={{
          fontWeight: "600",
          color: quiet ? (selected ? c.accent : c.text) : actionText,
        }}
      >
        {children}
      </T>
    </Pressable>
  );
}

export function Field({ label, ...props }) {
  const { c, scheme } = useUI();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <T style={{ fontWeight: "600", color: c.text }}>{label}</T>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={c.muted}
        selectionColor={c.textSelection}
        cursorColor={c.accent}
        keyboardAppearance={scheme}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        {...props}
        style={{
          backgroundColor: c.surface,
          color: c.text,
          borderColor: focused ? c.accent : c.outline,
          borderWidth: 1,
          borderRadius: 10,
          padding: 13,
          minHeight: props.multiline ? 96 : 50,
          textAlignVertical: props.multiline ? "top" : "center",
          fontSize: 17,
        }}
      />
    </View>
  );
}
