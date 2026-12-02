import React, { useState } from "react";
import { Pressable } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { springs } from "../design/tokens";
import { haptic as feedback } from "../motion/haptics";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * The single pressable used across the app: it compresses slightly under the
 * finger, springs back, and can add a haptic so every tap feels answered.
 *
 * @typedef {Omit<import("react-native").PressableProps, "style" | "children"> & {
 *   haptic?: keyof typeof feedback | null,
 *   scaleTo?: number,
 *   style?: any,
 *   children?: any,
 * }} PressableScaleProps
 */

/** @param {PressableScaleProps} props */
export function PressableScale({
  onPress = undefined,
  onLongPress = undefined,
  delayLongPress = undefined,
  onPressIn = undefined,
  onPressOut = undefined,
  haptic = "tap",
  scaleTo = 0.97,
  disabled = false,
  style = undefined,
  children = undefined,
  ...rest
}) {
  const scale = useSharedValue(1);
  const [pressed, setPressed] = useState(false);
  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  const resolvedStyle =
    typeof style === "function" ? style({ pressed }) : style;
  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...rest}
      disabled={disabled}
      accessibilityState={{ disabled, ...rest.accessibilityState }}
      onPressIn={(event) => {
        setPressed(true);
        scale.set(withSpring(scaleTo, springs.press));
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        setPressed(false);
        scale.set(withSpring(1, springs.snappy));
        onPressOut?.(event);
      }}
      onPress={
        onPress &&
        ((event) => {
          if (haptic) feedback[haptic]();
          onPress(event);
        })
      }
      onLongPress={onLongPress}
      delayLongPress={delayLongPress}
      style={[resolvedStyle, animated, disabled && { opacity: 0.45 }]}
    >
      {typeof children === "function" ? children({ pressed }) : children}
    </AnimatedPressable>
  );
}
