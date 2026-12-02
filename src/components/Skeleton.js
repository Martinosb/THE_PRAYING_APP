import React, { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { radius, space } from "../design/tokens";
import { useAppTheme } from "../theme";

/**
 * A placeholder block that breathes while content loads.
 *
 * @param {object} props
 * @param {number | string} [props.width]
 * @param {number} [props.height]
 * @param {number} [props.round]
 * @param {any} [props.style]
 */
export function Skeleton({
  width = "100%",
  height = 16,
  round = radius.xs,
  style = undefined,
}) {
  const { colors } = useAppTheme();
  const pulse = useSharedValue(0.55);
  useEffect(() => {
    pulse.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: 750, easing: Easing.inOut(Easing.quad) }),
          withTiming(0.55, {
            duration: 750,
            easing: Easing.inOut(Easing.quad),
          }),
        ),
        -1,
      ),
    );
  }, [pulse]);
  const animated = useAnimatedStyle(() => ({ opacity: pulse.value }));
  return (
    <Animated.View
      style={[
        {
          width: /** @type {any} */ (width),
          height,
          borderRadius: round,
          backgroundColor: colors.selection,
        },
        animated,
        style,
      ]}
    />
  );
}

/** The shape of the Today screen while the prayer book opens. */
export function TodaySkeleton() {
  const { colors } = useAppTheme();
  return (
    <View
      accessibilityLabel="Opening your prayer book"
      style={{ gap: space.xl }}
    >
      <View
        style={{
          borderRadius: radius.xl,
          padding: space.xxl,
          gap: space.lg,
          backgroundColor: colors.selection,
          opacity: 0.6,
          minHeight: 260,
        }}
      >
        <Skeleton width={90} height={12} />
        <Skeleton width="80%" height={30} />
        <Skeleton width="55%" height={30} />
        <View style={{ flex: 1 }} />
        <Skeleton width="100%" height={54} round={radius.md} />
      </View>
      {[0, 1, 2].map((key) => (
        <View key={key} style={{ gap: space.sm }}>
          <Skeleton width="70%" height={16} />
          <Skeleton width="40%" height={12} />
        </View>
      ))}
    </View>
  );
}
