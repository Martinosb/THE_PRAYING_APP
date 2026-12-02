import React, { useEffect } from "react";
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";
import { useAppTheme } from "../theme";

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// The app's mark: three nested arches around a point of light. Coordinates
// are in a 100×100 box so the mark scales cleanly.
const arches = [
  { d: "M18 86 V48 A32 32 0 0 1 82 48 V86", length: 177 },
  { d: "M28 86 V48 A22 22 0 0 1 72 48 V86", length: 145 },
  { d: "M38 86 V48 A12 12 0 0 1 62 48 V86", length: 114 },
];

/**
 * @param {object} props
 * @param {number} [props.size]
 * @param {string} [props.color] Arch colour (palette role or colour).
 * @param {string} [props.light] Colour of the point of light.
 * @param {boolean} [props.draw] Draw the arches in on mount.
 * @param {boolean} [props.glow] Let the light breathe gently.
 * @param {number} [props.strokeWidth]
 */
export function ArchMark({
  size = 72,
  color = "featuredAccent",
  light = "goldBright",
  draw = false,
  glow = false,
  strokeWidth = 3,
}) {
  const { colors } = useAppTheme();
  const stroke = colors[color] ?? color;
  const dot = colors[light] ?? light;
  const progress = useSharedValue(draw ? 0 : 1);
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (draw)
      progress.set(
        withTiming(1, {
          duration: 1100,
          easing: Easing.bezier(0.4, 0, 0.2, 1),
        }),
      );
  }, [draw, progress]);

  useEffect(() => {
    if (!glow) return;
    pulse.set(
      withDelay(
        400,
        withRepeat(
          withSequence(
            withTiming(1.35, {
              duration: 1600,
              easing: Easing.inOut(Easing.sin),
            }),
            withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.sin) }),
          ),
          -1,
        ),
      ),
    );
  }, [glow, pulse]);

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      {arches.map((arch, index) => (
        <ArchStroke
          key={arch.d}
          arch={arch}
          index={index}
          progress={progress}
          stroke={stroke}
          strokeWidth={strokeWidth}
        />
      ))}
      <LightDot progress={progress} pulse={pulse} color={dot} />
    </Svg>
  );
}

function ArchStroke({ arch, index, progress, stroke, strokeWidth }) {
  const props = useAnimatedProps(() => {
    // Outer arch first, inner last, overlapping slightly.
    const start = index * 0.18;
    const local = Math.min(
      1,
      Math.max(0, (progress.value - start) / (1 - start)),
    );
    return { strokeDashoffset: arch.length * (1 - local) };
  });
  return (
    <AnimatedPath
      d={arch.d}
      fill="none"
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeLinecap="butt"
      strokeDasharray={[arch.length, arch.length]}
      animatedProps={props}
    />
  );
}

function LightDot({ progress, pulse, color }) {
  const props = useAnimatedProps(() => ({
    r:
      4.2 *
      pulse.value *
      Math.min(1, Math.max(0, (progress.value - 0.7) / 0.3)),
    opacity: Math.min(1, Math.max(0, (progress.value - 0.6) / 0.4)),
  }));
  return <AnimatedCircle cx={50} cy={50} fill={color} animatedProps={props} />;
}
