import React, { useEffect, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { useAppTheme } from "./theme";

const colors = ["#BD8C38", "#EDC980", "#E5D8B6", "#6C8D78", "#92AB95"];
const duration = 1650;
const paperCount = 36;
const flightFrames = [0, 0.12, 0.28, 0.5, 0.75, 1];

const papers = Array.from({ length: paperCount }, (_, index) => {
  const angle = (index / paperCount) * 2 * Math.PI;
  const arc = index % (paperCount / 2);
  const inner = index % 2 === 0;
  const spread = inner ? 0.31 + (index % 5) * 0.025 : 0.76 + (arc % 5) * 0.04;
  const lift = Math.sin(angle) * (inner ? 0.17 : 0.29) - 0.25;
  const landing = 0.29 + (index % 7) * 0.037;
  const start = 0.055 + (index % 4) * 0.018;
  const end = 0.83 + (index % 5) * 0.04;
  return {
    x: Math.cos(angle) * spread,
    lift,
    fall: landing - lift,
    turn: index % 2 === 0 ? 180 : -210,
    start,
    end,
    times: flightFrames.map((time) => start + time * (end - start)),
    color: colors[index % colors.length],
    width: inner ? 3 : 5,
    height: inner ? 5 : 9,
  };
});

/**
 * A short burst of paper around a gold check.
 *
 * @param {object} props
 * @param {{ x: number, y: number }} [props.origin] Window coordinates of the burst.
 * @param {"prayed" | "answered"} [props.variant]
 * @param {() => void} [props.onDone]
 * @param {boolean} [props.medallion] Draw the gold check in the middle.
 */
export function PrayerConfetti({
  origin = undefined,
  variant = "prayed",
  onDone = undefined,
  medallion = true,
}) {
  const { colors: c } = useAppTheme();
  const screen = useWindowDimensions();
  const grand = variant === "answered";
  const width = screen.width * (grand ? 1.35 : 1);
  const height = screen.height * (grand ? 1.2 : 1);
  const [visible, setVisible] = useState(false);
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let active = true;
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: grand ? duration * 1.35 : duration,
      easing: Easing.linear,
      useNativeDriver: Platform.OS !== "web",
      isInteraction: false,
    });
    const subscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      (enabled) => {
        if (enabled) {
          active = false;
          animation.stop();
          setVisible(false);
        }
      },
    );
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((reducedMotion) => {
        if (!active || reducedMotion) return;
        setVisible(true);
        animation.start(({ finished }) => {
          if (active && finished) {
            setVisible(false);
            onDone?.();
          }
        });
      })
      .catch(() => {});
    return () => {
      active = false;
      animation.stop();
      subscription?.remove();
    };
    // The burst plays once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress]);

  if (!visible) return null;

  function animate(inputRange, outputRange) {
    return progress.interpolate({
      inputRange,
      outputRange,
      extrapolate: "clamp",
    });
  }

  return (
    <View
      pointerEvents="none"
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}
    >
      <View
        style={[styles.origin, origin && { left: origin.x, top: origin.y }]}
      >
        {medallion && (
          <Animated.View
            style={[
              styles.halo,
              {
                borderColor: c.featuredAccent,
                opacity: animate([0.04, 0.12, 0.5], [0, 0.6, 0]),
                transform: [{ scale: animate([0.04, 0.5], [0.7, 1.85]) }],
              },
            ]}
          />
        )}
        {papers.map((paper, index) => (
          <Animated.View
            key={index}
            style={[
              styles.paper,
              {
                width: paper.width,
                height: paper.height,
                backgroundColor: paper.color,
                opacity: animate(
                  [
                    paper.start,
                    paper.start + 0.07,
                    paper.end - 0.24,
                    paper.end,
                  ],
                  [0, 1, 0.9, 0],
                ),
                transform: [
                  {
                    translateX: animate(
                      paper.times,
                      flightFrames.map(
                        (time) =>
                          width * 0.46 * paper.x * (1 - (1 - time) ** 3),
                      ),
                    ),
                  },
                  {
                    translateY: animate(
                      paper.times,
                      flightFrames.map(
                        (time) =>
                          height *
                          (paper.lift * (1 - (1 - time) ** 4) +
                            paper.fall * time ** 2),
                      ),
                    ),
                  },
                  {
                    rotate: animate(
                      [paper.start, paper.end],
                      [`${index * 19}deg`, `${index * 19 + paper.turn}deg`],
                    ),
                  },
                  {
                    scaleX: animate(
                      paper.times,
                      [0.65, 1, 0.45, 0.9, 0.55, 0.85],
                    ),
                  },
                ],
              },
            ]}
          />
        ))}
        {medallion && (
          <Animated.View
            style={[
              styles.medallion,
              {
                backgroundColor: c.featured,
                borderColor: c.featuredAccent,
                opacity: animate([0, 0.12, 0.62, 0.82], [0, 1, 1, 0]),
                transform: [
                  {
                    scale: animate(
                      [0, 0.12, 0.25, 0.62, 0.82],
                      [0.64, 1.07, 1, 1, 0.95],
                    ),
                  },
                ],
              },
            ]}
          >
            <Animated.View
              style={[
                styles.check,
                {
                  borderColor: c.featuredAccent,
                  opacity: animate([0.08, 0.2], [0, 1]),
                  transform: [
                    { rotate: "45deg" },
                    { scale: animate([0.08, 0.2, 0.28], [0.65, 1.08, 1]) },
                  ],
                },
              ]}
            />
          </Animated.View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  origin: {
    position: "absolute",
    left: "50%",
    top: "42%",
    alignItems: "center",
    justifyContent: "center",
  },
  paper: {
    position: "absolute",
    borderRadius: 1,
  },
  halo: {
    position: "absolute",
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: StyleSheet.hairlineWidth,
  },
  medallion: {
    position: "absolute",
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  check: {
    width: 12,
    height: 22,
    marginTop: -4,
    borderBottomWidth: 2,
    borderRightWidth: 2,
  },
});
