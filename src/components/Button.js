import React from "react";
import { ActivityIndicator, View } from "react-native";
import { radius, space } from "../design/tokens";
import { useAppTheme } from "../theme";
import { Icon } from "./Icon";
import { PressableScale } from "./PressableScale";
import { Text } from "./Text";

const sizes = {
  lg: {
    height: 54,
    padding: space.xxl,
    icon: 20,
    text: "label",
    radius: radius.md,
  },
  md: {
    height: 46,
    padding: space.lg,
    icon: 18,
    text: "label",
    radius: radius.md,
  },
  sm: {
    height: 36,
    padding: space.md,
    icon: 16,
    text: "captionStrong",
    radius: radius.sm,
  },
};

function tones(colors, variant, pressed) {
  switch (variant) {
    case "secondary":
      return {
        background: pressed ? colors.pressed : colors.surface,
        border: colors.outline,
        text: colors.text,
      };
    case "tertiary":
      return {
        background: pressed ? colors.pressed : "transparent",
        border: "transparent",
        text: colors.accent,
      };
    case "destructive":
      return {
        background: pressed ? colors.errorSoft : "transparent",
        border: colors.error,
        text: colors.error,
      };
    case "featured":
      return {
        background: colors.featuredAction,
        border: colors.featuredAction,
        text: colors.featuredActionText,
      };
    case "onFeatured":
      return {
        background: pressed ? "rgba(255,255,255,0.12)" : "transparent",
        border: colors.featuredOutline,
        text: colors.onFeatured,
      };
    default:
      return {
        background: colors.accent,
        border: colors.accent,
        text: colors.onAccent,
      };
  }
}

/**
 * @param {object} props
 * @param {React.ReactNode} props.children
 * @param {() => void} [props.onPress]
 * @param {"primary" | "secondary" | "tertiary" | "destructive" | "featured" | "onFeatured"} [props.variant]
 * @param {"lg" | "md" | "sm"} [props.size]
 * @param {import("./Icon").IconName} [props.icon]
 * @param {import("./Icon").IconName} [props.iconRight]
 * @param {boolean} [props.loading]
 * @param {boolean} [props.disabled]
 * @param {boolean} [props.block] Stretch to the container width.
 * @param {string} [props.label] Accessibility label when it differs from the text.
 * @param {any} [props.haptic]
 * @param {any} [props.style]
 * @param {string} [props.testID]
 */
export function Button({
  children,
  onPress = undefined,
  variant = "primary",
  size = "lg",
  icon = undefined,
  iconRight = undefined,
  loading = false,
  disabled = false,
  block = false,
  label = undefined,
  haptic = "tap",
  style = undefined,
  testID = undefined,
}) {
  const { colors } = useAppTheme();
  const metrics = sizes[size];
  return (
    <PressableScale
      testID={testID}
      onPress={onPress}
      disabled={disabled || loading}
      haptic={haptic}
      accessibilityLabel={label}
      accessibilityState={{ busy: loading }}
      style={({ pressed }) => {
        const tone = tones(colors, variant, pressed);
        return [
          {
            minHeight: metrics.height,
            paddingHorizontal:
              variant === "tertiary" ? space.sm : metrics.padding,
            borderRadius: metrics.radius,
            borderCurve: "continuous",
            borderWidth: variant === "tertiary" ? 0 : 1,
            backgroundColor: tone.background,
            borderColor: tone.border,
            alignItems: "center",
            justifyContent: "center",
            alignSelf: block ? "stretch" : "flex-start",
          },
          style,
        ];
      }}
    >
      {({ pressed }) => {
        const tone = tones(colors, variant, pressed);
        return (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: space.sm,
            }}
          >
            {loading ? (
              <ActivityIndicator size="small" color={tone.text} />
            ) : (
              icon && (
                <Icon
                  name={icon}
                  size={metrics.icon}
                  color={tone.text}
                  weight="semibold"
                />
              )
            )}
            <Text
              variant={/** @type {any} */ (metrics.text)}
              color={tone.text}
              numberOfLines={2}
              align="center"
              style={{ flexShrink: 1 }}
            >
              {children}
            </Text>
            {iconRight && !loading && (
              <Icon
                name={iconRight}
                size={metrics.icon}
                color={tone.text}
                weight="semibold"
              />
            )}
          </View>
        );
      }}
    </PressableScale>
  );
}
