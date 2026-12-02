import React, { useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { elevation, radius, springs } from "../design/tokens";
import { haptic } from "../motion/haptics";
import { useAppTheme } from "../theme";
import { Text } from "./Text";

/**
 * Evenly divided options with a selection pill that glides between them.
 *
 * @param {object} props
 * @param {{ value: string, label: string, count?: number }[]} props.options
 * @param {string} props.value
 * @param {(value: string) => void} props.onChange
 * @param {string} [props.label] Accessibility label for the group.
 * @param {any} [props.style]
 */
export function SegmentedControl({
  options,
  value,
  onChange,
  label = undefined,
  style = undefined,
}) {
  const { colors, scheme } = useAppTheme();
  const [width, setWidth] = useState(0);
  const index = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const segment = width / options.length;
  const offset = useSharedValue(0);
  const placed = useRef(false);
  useEffect(() => {
    if (!segment) return;
    if (placed.current) offset.set(withSpring(index * segment, springs.snappy));
    else offset.set(index * segment);
    placed.current = true;
  }, [index, segment, offset]);
  const indicator = useAnimatedStyle(() => ({
    transform: [{ translateX: offset.value }],
  }));
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width - 6)}
      style={[
        {
          flexDirection: "row",
          padding: 3,
          borderRadius: radius.md,
          backgroundColor: colors.sunken,
          minHeight: 40,
        },
        style,
      ]}
    >
      {segment > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: "absolute",
              top: 3,
              bottom: 3,
              left: 3,
              width: segment,
              borderRadius: radius.sm,
              borderCurve: "continuous",
              backgroundColor: colors.raised,
            },
            elevation(1, colors, scheme),
            indicator,
          ]}
        />
      )}
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            aria-selected={selected}
            onPress={() => {
              if (selected) return;
              haptic.select();
              onChange(option.value);
            }}
            style={{
              flex: 1,
              minHeight: 36,
              alignItems: "center",
              justifyContent: "center",
              flexDirection: "row",
              gap: 6,
              paddingHorizontal: 6,
            }}
          >
            <Text
              variant="captionStrong"
              color={selected ? "text" : "muted"}
              numberOfLines={1}
            >
              {option.label}
            </Text>
            {option.count !== undefined && (
              <Text variant="caption" color="subtle">
                {option.count}
              </Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
