import React, { useEffect } from "react";
import { Share, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { localDate } from "../prayer-stats";
import { radius, space, springs } from "../design/tokens";
import { useAppTheme } from "../theme";
import { Icon } from "./Icon";
import { IconButton } from "./IconButton";
import { PressableScale } from "./PressableScale";
import { Text } from "./Text";

/**
 * The flame and the number of days in a row. It glows gold once today is
 * prayed and rests quietly while today is still open.
 *
 * @param {object} props
 * @param {number} props.count
 * @param {boolean} props.todayDone
 * @param {() => void} [props.onPress]
 */
export function StreakChip({ count, todayDone, onPress = undefined }) {
  const { colors } = useAppTheme();
  const pop = useSharedValue(1);
  useEffect(() => {
    if (todayDone && count > 0)
      pop.set(
        withSequence(
          withSpring(1.18, springs.bouncy),
          withSpring(1, springs.snappy),
        ),
      );
  }, [todayDone, count, pop]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  const lit = todayDone && count > 0;
  return (
    <PressableScale
      onPress={onPress}
      haptic="tap"
      accessibilityLabel={
        count > 0
          ? `${count} day prayer streak${todayDone ? "" : ", pray today to continue it"}`
          : "No streak yet. Pray today to start one."
      }
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        paddingLeft: space.sm + 2,
        paddingRight: space.md,
        height: 36,
        borderRadius: radius.pill,
        backgroundColor: lit ? colors.goldSoft : colors.selection,
        borderWidth: 1,
        borderColor: lit ? colors.goldBright : "transparent",
      }}
    >
      <Animated.View style={style}>
        <Icon
          name="flame"
          size={18}
          filled={lit}
          color={lit ? "gold" : "subtle"}
        />
      </Animated.View>
      <Text
        variant="label"
        color={lit ? "gold" : "muted"}
        style={{ fontVariant: ["tabular-nums"] }}
      >
        {count}
      </Text>
    </PressableScale>
  );
}

/**
 * Monday to Sunday: gold for prayed days, a dashed ring for a graced day,
 * an outline for today and quiet numbers for days still to come.
 *
 * @param {object} props
 * @param {{ date: string, prayed: boolean, graced: boolean, today: boolean, future: boolean }[]} props.days
 * @param {boolean} [props.large]
 * @param {boolean} [props.onDark] For the dark featured background.
 */
export function WeekStrip({ days, large = false, onDark = false }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
      {days.map((item, index) => (
        <DayDot
          key={item.date}
          item={item}
          index={index}
          size={large ? 38 : 34}
          onDark={onDark}
        />
      ))}
    </View>
  );
}

function DayDot({ item, index, size, onDark }) {
  const { colors } = useAppTheme();
  const date = localDate(item.date);
  const fill = useSharedValue(item.prayed ? 1 : 0);
  const enter = useSharedValue(0);
  useEffect(() => {
    enter.set(withDelay(index * 35, withSpring(1, springs.snappy)));
  }, [enter, index]);
  useEffect(() => {
    fill.set(
      item.prayed
        ? withSequence(
            withTiming(0, { duration: 0 }),
            withSpring(1, springs.bouncy),
          )
        : withTiming(0, { duration: 160 }),
    );
  }, [item.prayed, fill]);
  const fillStyle = useAnimatedStyle(() => ({
    transform: [{ scale: fill.value }],
    opacity: Math.min(1, fill.value * 1.4),
  }));
  const enterStyle = useAnimatedStyle(() => ({
    opacity: enter.value,
    transform: [{ translateY: (1 - enter.value) * 6 }],
  }));
  const status = item.prayed
    ? "prayed"
    : item.graced
      ? "grace day"
      : item.future
        ? "upcoming"
        : "no prayer logged";
  return (
    <Animated.View
      accessible
      accessibilityLabel={`${date.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}, ${status}`}
      style={[{ alignItems: "center", gap: 6, flex: 1 }, enterStyle]}
    >
      <Text
        variant="captionStrong"
        color={
          onDark
            ? item.today
              ? "onFeatured"
              : "featuredMuted"
            : item.today
              ? "text"
              : "subtle"
        }
        style={{ fontSize: 12 }}
      >
        {date.toLocaleDateString(undefined, { weekday: "narrow" })}
      </Text>
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          alignItems: "center",
          justifyContent: "center",
          borderWidth: item.today && !item.prayed ? 1.5 : item.graced ? 1.5 : 0,
          borderStyle: item.graced ? "dashed" : "solid",
          borderColor: item.graced
            ? colors.goldBright
            : onDark
              ? colors.featuredAccent
              : colors.accent,
          backgroundColor:
            item.future || item.prayed || item.graced || item.today
              ? "transparent"
              : onDark
                ? "rgba(255,255,255,0.07)"
                : colors.sunken,
        }}
      >
        <Animated.View
          style={[
            {
              position: "absolute",
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: colors.goldBright,
              alignItems: "center",
              justifyContent: "center",
            },
            fillStyle,
          ]}
        >
          <Icon
            name="check"
            size={size * 0.46}
            color={colors.onGold}
            weight="bold"
          />
        </Animated.View>
        {!item.prayed && (
          <Text
            variant="caption"
            color={onDark ? "featuredMuted" : item.future ? "subtle" : "muted"}
            style={{ fontSize: 12, opacity: onDark && item.future ? 0.6 : 1 }}
          >
            {date.getDate()}
          </Text>
        )}
      </View>
    </Animated.View>
  );
}

/**
 * @param {object} props
 * @param {{ text: string, reference: string }} props.verse
 * @param {string} [props.overline]
 * @param {(content: any) => void} [props.onShare]
 */
export function VerseCard({
  verse,
  overline = "Verse for today",
  onShare = undefined,
}) {
  const { colors } = useAppTheme();
  return (
    <View
      style={{
        borderRadius: radius.lg,
        borderCurve: "continuous",
        padding: space.xl,
        gap: space.md,
        backgroundColor: colors.goldSoft,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <View
          style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}
        >
          <Icon name="quote" size={16} color="gold" />
          <Text variant="overline" color="gold">
            {overline}
          </Text>
        </View>
        <IconButton
          icon="share"
          label="Share verse"
          size={36}
          color="gold"
          onPress={() =>
            onShare
              ? onShare({
                  overline: overline,
                  title: verse.reference,
                  body: verse.text,
                  text: `“${verse.text}” — ${verse.reference}`,
                })
              : Share.share({
                  message: `“${verse.text}” — ${verse.reference}`,
                }).catch(() => {})
          }
        />
      </View>
      <Text variant="scripture" selectable>
        {verse.text}
      </Text>
      <Text variant="captionStrong" color="muted">
        {verse.reference}
      </Text>
    </View>
  );
}
