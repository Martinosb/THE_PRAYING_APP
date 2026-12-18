import React, { forwardRef, useState } from "react";
import {
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { fonts, radius, space } from "../design/tokens";
import { useAppTheme } from "../theme";
import { Text } from "./Text";

export type FieldProps = Omit<TextInputProps, "style"> & {
  label?: string;
  helper?: string;
  error?: string;
  /** Larger serif text, for the main thing being written. */
  large?: boolean;
  /** Show the remaining characters as the limit approaches. */
  showCount?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * A labelled text field with a calm focus state, helper text and an
 * optional character count that appears as the limit approaches.
 */
export const Field = forwardRef<React.ComponentRef<typeof TextInput>, FieldProps>(function Field(
  {
    label,
    helper = undefined,
    error = undefined,
    large = false,
    showCount = false,
    style = undefined,
    ...props
  },
  ref,
) {
  const { colors, scheme } = useAppTheme();
  const [focused, setFocused] = useState(false);
  const length = props.value?.length ?? 0;
  const nearLimit = props.maxLength && length > props.maxLength * 0.8;
  return (
    <View style={[{ gap: space.xs + 2 }, style]}>
      {!!label && (
        <Text variant="captionStrong" color="muted">
          {label}
        </Text>
      )}
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        accessibilityHint={helper}
        placeholderTextColor={colors.subtle}
        selectionColor={colors.textSelection}
        cursorColor={colors.accent}
        keyboardAppearance={scheme}
        {...props}
        onFocus={(event) => {
          setFocused(true);
          props.onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          props.onBlur?.(event);
        }}
        style={{
          backgroundColor: colors.surface,
          color: colors.text,
          borderColor: error
            ? colors.error
            : focused
              ? colors.accent
              : colors.outline,
          borderWidth: focused || error ? 1.5 : 1,
          borderRadius: radius.md,
          borderCurve: "continuous",
          paddingHorizontal: space.lg - (focused || error ? 0.5 : 0),
          paddingVertical: space.md + 1,
          minHeight: props.multiline ? (large ? 132 : 104) : 52,
          textAlignVertical: props.multiline ? "top" : "center",
          fontFamily: large ? fonts.serif : fonts.sans,
          fontSize: large ? 21 : 17,
          lineHeight: large ? 28 : 24,
        }}
      />
      {(!!error || !!helper || (showCount && nearLimit)) && (
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            gap: space.md,
          }}
        >
          <Text
            variant="caption"
            color={error ? "error" : "subtle"}
            accessibilityRole={error ? "alert" : undefined}
            style={{ flex: 1 }}
          >
            {error || helper || ""}
          </Text>
          {showCount && nearLimit && (
            <Text
              variant="caption"
              color={length >= props.maxLength ? "error" : "subtle"}
            >
              {props.maxLength - length}
            </Text>
          )}
        </View>
      )}
    </View>
  );
});
