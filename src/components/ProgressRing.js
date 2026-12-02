import React, { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedProps,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import { springs } from "../design/tokens";
import { useAppTheme } from "../theme";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/**
 * A ring that fills toward `value` (0–1) with a spring.
 *
 * @param {object} props
 * @param {number} props.value
 * @param {number} [props.size]
 * @param {number} [props.stroke]
 * @param {string} [props.color]
 * @param {string} [props.track]
 * @param {React.ReactNode} [props.children] Centred content.
 * @param {string} [props.label]
 * @param {boolean} [props.animateFromZero]
 */
export function ProgressRing({
  value,
  size = 44,
  stroke = 4,
  color = "gold",
  track = "chartTrack",
  children = undefined,
  label = undefined,
  animateFromZero = true,
}) {
  const { colors } = useAppTheme();
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(1, value || 0));
  const progress = useSharedValue(animateFromZero ? 0 : clamped);
  useEffect(() => {
    progress.value =
      clamped >= 1
        ? withSpring(1, springs.settle)
        : withTiming(clamped, { duration: 700 });
  }, [clamped, progress]);
  const props = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - progress.value),
  }));
  return (
    <View
      accessible={!!label}
      accessibilityRole={label ? "progressbar" : undefined}
      accessibilityLabel={label}
      accessibilityValue={
        label ? { min: 0, max: 100, now: Math.round(clamped * 100) } : undefined
      }
      style={{
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Svg
        width={size}
        height={size}
        style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}
      >
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors[track] ?? track}
          strokeWidth={stroke}
          fill="none"
        />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors[color] ?? color}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={[circumference, circumference]}
          animatedProps={props}
        />
      </Svg>
      {children}
    </View>
  );
}
