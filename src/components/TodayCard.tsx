import React, { useEffect, useRef, useState } from "react";
import { useWindowDimensions, View } from "react-native";
import Animated, {
  Extrapolation,
  FadeOut,
  interpolate,
  Keyframe,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import { scheduleOnRN } from "react-native-worklets";
import { elevation, radius, space, springs } from "../design/tokens";
import { haptic } from "../motion/haptics";
import { nativeOnly } from "../motion/layout";
import { useAppTheme } from "../theme";
import { Button } from "./Button";
import { Icon } from "./Icon";
import { IconButton } from "./IconButton";
import { PressableScale } from "./PressableScale";
import { Text } from "./Text";

const enter = new Keyframe({
  0: { opacity: 0, transform: [{ translateY: 26 }, { scale: 0.94 }] },
  60: { opacity: 1, transform: [{ translateY: -2 }, { scale: 1.005 }] },
  100: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
}).duration(520);

const leave = new Keyframe({
  0: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
  100: { opacity: 0, transform: [{ translateY: -28 }, { scale: 0.95 }] },
}).duration(260);

export type NextPreview = {
  request: any;
  category?: any;
  reason: string;
  pinned?: boolean;
  scripture?: { text: string, reference?: string } | null;
  position: number;
};

export type TodayCardProps = {
  request: any;
  category?: any;
  reason: string;
  pinned?: boolean;
  scripture?: { text: string, reference?: string } | null;
  /** 1-based place in today's list. */
  position: number;
  total: number;
  /** Cards waiting underneath (0–2 are drawn). */
  behind: number;
  /** The prayer waiting underneath, drawn as a preview while the top card swipes away. */
  next?: NextPreview | null;
  /** Show the "Prayed" state. */
  celebrating?: boolean;
  showHint?: boolean;
  /** Open focus mode. */
  onPray: () => void;
  onPrayed: (origin: { x: number, y: number }) => void;
  onSwipePrayed?: (origin: { x: number, y: number }) => void;
  onSkip: () => void;
  onOpen: () => void;
};

/**
 * The featured prayer on Today, drawn as the top of a small deck.
 */
export function TodayCard({
  request,
  category = undefined,
  reason,
  pinned = false,
  scripture = null,
  position,
  total,
  behind,
  next = null,
  celebrating = false,
  showHint = false,
  onPray,
  onPrayed,
  onSwipePrayed = undefined,
  onSkip,
  onOpen,
}: TodayCardProps) {
  const { colors, scheme } = useAppTheme();
  const { width } = useWindowDimensions();
  const card = useRef<React.ComponentRef<typeof View>>(null);
  const [swiped, setSwiped] = useState(false);
  const x = useSharedValue(0);
  const threshold = Math.min(130, width * 0.28);

  function origin() {
    return new Promise<{ x: number; y: number }>((resolve) => {
      const node = card.current;
      if (!node?.measureInWindow) return resolve({ x: width / 2, y: 280 });
      node.measureInWindow((left, top, w, h) =>
        resolve({ x: left + w / 2, y: top + h * 0.42 }),
      );
    });
  }

  async function prayed() {
    onPrayed(await origin());
  }

  async function finishSwipe(direction) {
    setSwiped(true);
    if (direction < 0) return onSkip();
    const at = await origin();
    (onSwipePrayed ?? onPrayed)(at);
  }

  const pan = usePanGesture({
    activeOffsetX: [-14, 14],
    failOffsetY: [-12, 12],
    enabled: !celebrating,
    onUpdate: (event) => {
      x.set(event.translationX);
    },
    onDeactivate: (event) => {
      const fling = Math.abs(event.velocityX) > 900;
      if (Math.abs(event.translationX) > threshold || fling) {
        const direction = event.translationX > 0 ? 1 : -1;
        x.set(withTiming(direction * width * 1.2, { duration: 220 }));
        scheduleOnRN(finishSwipe, direction);
      } else {
        x.set(withSpring(0, springs.snappy));
      }
    },
  });

  // A tick under the finger when the swipe crosses the point of no return.
  useAnimatedReaction(
    () => (x.value > threshold ? 1 : x.value < -threshold ? -1 : 0),
    (side, previous) => {
      if (side !== 0 && side !== previous) scheduleOnRN(haptic.tap);
    },
  );

  const cardStyle = useAnimatedStyle(
    () =>
      ({
        transform: [
          { translateX: x.value },
          {
            rotate: `${interpolate(x.value, [-width, 0, width], [-9, 0, 9])}deg`,
          },
        ],
      } as any),
  );
  const prayedLabel = useAnimatedStyle(() => ({
    opacity: interpolate(x.value, [16, threshold], [0, 1], Extrapolation.CLAMP),
    transform: [
      {
        scale: interpolate(
          x.value,
          [16, threshold],
          [0.85, 1],
          Extrapolation.CLAMP,
        ),
      },
    ],
  }));
  const skipLabel = useAnimatedStyle(() => ({
    opacity: interpolate(
      x.value,
      [-threshold, -16],
      [1, 0],
      Extrapolation.CLAMP,
    ),
    transform: [
      {
        scale: interpolate(
          x.value,
          [-threshold, -16],
          [1, 0.85],
          Extrapolation.CLAMP,
        ),
      },
    ],
  }));
  // 0 at rest, 1 once the card is dragged past the threshold.
  const lift = useDerivedValue(() =>
    interpolate(Math.abs(x.value), [0, threshold], [0, 1], Extrapolation.CLAMP),
  );
  const deckStyle = useAnimatedStyle(
    () =>
      ({
        // Scale from the bottom edge so the deck keeps peeking out below the
        // card, and finish at full size so the hand-off to the top is seamless.
        transformOrigin: "50% 100%",
        transform: [{ scale: 0.95 + 0.05 * lift.value }],
      } as any),
  );

  return (
    <View style={{ paddingBottom: behind > 1 ? 18 : behind > 0 ? 10 : 0 }}>
      {behind > 1 && <DeckLayer depth={2} />}
      {behind > 0 && (
        <Animated.View
          style={[
            { position: "absolute", left: 0, right: 0, top: 0, bottom: 0 },
            deckStyle,
          ]}
        >
          {next ? (
            <NextCardPreview
              next={next}
              total={total}
              lift={lift}
              showHint={showHint && !celebrating}
            />
          ) : (
            <DeckLayer depth={1} />
          )}
        </Animated.View>
      )}
      <Animated.View
        entering={nativeOnly(enter)}
        exiting={nativeOnly(swiped ? FadeOut.duration(1) : leave)}
      >
        <GestureDetector gesture={pan} touchAction="pan-y">
          <Animated.View
            ref={card}
            collapsable={false}
            style={[
              {
                backgroundColor: colors.featured,
                borderRadius: radius.xl,
                borderCurve: "continuous",
                overflow: "hidden",
              },
              elevation(scheme === "dark" ? 0 : 2, colors, scheme),
              cardStyle,
            ]}
          >
            <PressableScale
              onPress={onOpen}
              haptic={null}
              scaleTo={0.99}
              disabled={celebrating}
              accessibilityLabel={`${request.title}. ${reason}. Opens the request.`}
              accessibilityActions={[
                { name: "prayed", label: "Mark as prayed" },
                { name: "skip", label: "Skip for today" },
              ]}
              onAccessibilityAction={(event) => {
                if (event.nativeEvent.actionName === "prayed") prayed();
                if (event.nativeEvent.actionName === "skip") onSkip();
              }}
              style={{
                padding: space.xxl,
                gap: space.md,
                paddingBottom: space.sm,
              }}
            >
              <CardFace
                request={request}
                category={category}
                reason={reason}
                pinned={pinned}
                scripture={scripture}
                position={position}
                total={total}
              />
            </PressableScale>
            <View
              style={{
                flexDirection: "row",
                gap: space.sm,
                padding: space.xxl,
                paddingTop: space.md,
              }}
            >
              <Button
                variant="featured"
                icon="pray"
                onPress={onPray}
                disabled={celebrating}
                style={{ flex: 1 }}
                testID="today-pray"
              >
                Pray
              </Button>
              <IconButton
                testID="today-prayed"
                icon="check"
                label="Mark as prayed"
                variant="onFeatured"
                size={54}
                haptic={null}
                disabled={celebrating}
                onPress={prayed}
              />
              <IconButton
                icon="skip"
                label="Skip for today"
                variant="onFeatured"
                size={54}
                disabled={celebrating}
                onPress={onSkip}
              />
            </View>
            {showHint && !celebrating && (
              <View
                style={{
                  alignItems: "center",
                  paddingBottom: space.lg,
                  marginTop: -space.sm,
                }}
              >
                <Text variant="caption" color="featuredMuted">
                  Swipe right when you’ve prayed · left to skip
                </Text>
              </View>
            )}
            <SwipeLabel
              style={prayedLabel}
              side="left"
              icon="check"
              label="Prayed"
            />
            <SwipeLabel
              style={skipLabel}
              side="right"
              icon="skip"
              label="Skip"
            />
            {celebrating && <PrayedOverlay title={request.title} />}
          </Animated.View>
        </GestureDetector>
      </Animated.View>
    </View>
  );
}

function CardFace({
  request,
  category,
  reason,
  pinned,
  scripture,
  position,
  total,
}) {
  const { colors } = useAppTheme();
  return (
    <>
      <CardHeader
                category={category}
                pinned={pinned}
                position={position}
                total={total}
              />
              <Text
                variant="title"
                color="onFeatured"
                style={{ fontSize: 30, lineHeight: 36 }}
                numberOfLines={4}
              >
                {request.title}
              </Text>
              <Text variant="captionStrong" color="featuredAccent">
                {reason}
              </Text>
              {!!request.details && (
                <Text variant="callout" color="featuredMuted" numberOfLines={3}>
                  {request.details}
                </Text>
              )}
              {!!scripture && (
                <View
                  style={{
                    borderLeftWidth: 2,
                    borderLeftColor: colors.featuredAccent,
                    paddingLeft: space.md,
                    gap: 2,
                    marginTop: space.xs,
                  }}
                >
                  <Text
                    variant="scripture"
                    color="onFeatured"
                    numberOfLines={3}
                    style={{ fontSize: 17, lineHeight: 24 }}
                  >
                    {scripture.text}
                  </Text>
                  {!!scripture.reference && (
                    <Text variant="caption" color="featuredAccent">
                      {scripture.reference}
                    </Text>
                  )}
                </View>
              )}
    </>
  );
}

/**
 * What waits underneath the top card: a full copy of the next prayer's card
 * (same colour, content and buttons) that is only there to be looked at. A dim
 * veil lifts as the top card is dragged away, so at rest the deck reads as
 * separate cards and mid-swipe the next one looks just like the top card.
 */
function NextCardPreview({ next, total, lift, showHint }) {
  const { colors } = useAppTheme();
  const veil = useAnimatedStyle(() => ({
    opacity: interpolate(lift.value, [0, 1], [0.55, 0]),
  }));
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        flex: 1,
        backgroundColor: colors.featured,
        borderRadius: radius.xl,
        borderCurve: "continuous",
        overflow: "hidden",
      }}
    >
      <View
        style={{ padding: space.xxl, gap: space.md, paddingBottom: space.sm }}
      >
        <CardFace
          request={next.request}
          category={next.category}
          reason={next.reason}
          pinned={!!next.pinned}
          scripture={next.scripture ?? null}
          position={next.position}
          total={total}
        />
      </View>
      <View
        style={{
          flexDirection: "row",
          gap: space.sm,
          padding: space.xxl,
          paddingTop: space.md,
        }}
      >
        <Button
          variant="featured"
          icon="pray"
          onPress={() => {}}
          style={{ flex: 1 }}
        >
          Pray
        </Button>
        <IconButton
          icon="check"
          label="Mark as prayed"
          variant="onFeatured"
          size={54}
          haptic={null}
          onPress={() => {}}
        />
        <IconButton
          icon="skip"
          label="Skip for today"
          variant="onFeatured"
          size={54}
          onPress={() => {}}
        />
      </View>
      {showHint && (
        <View
          style={{
            alignItems: "center",
            paddingBottom: space.lg,
            marginTop: -space.sm,
          }}
        >
          <Text variant="caption" color="featuredMuted">
            Swipe right when you’ve prayed · left to skip
          </Text>
        </View>
      )}
      <Animated.View
        style={[
          {
            position: "absolute",
            left: 0,
            right: 0,
            top: 0,
            bottom: 0,
            backgroundColor: "#000",
          },
          veil,
        ]}
      />
    </View>
  );
}

function CardHeader({ category, pinned, position, total }) {
  const { colors } = useAppTheme();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: space.md,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          paddingHorizontal: space.sm + 2,
          paddingVertical: 4,
          borderRadius: radius.pill,
          backgroundColor: "rgba(255,255,255,0.08)",
          flexShrink: 1,
        }}
      >
        {category?.color && (
          <View
            style={{
              width: 7,
              height: 7,
              borderRadius: 4,
              backgroundColor: category.color,
            }}
          />
        )}
        <Text
          variant="overline"
          color="featuredAccent"
          numberOfLines={1}
          style={{ flexShrink: 1 }}
        >
          {category?.name || "Prayer"}
        </Text>
        {pinned && (
          <Icon name="pin" size={12} color={colors.featuredAccent} filled />
        )}
      </View>
      {total > 1 && (
        <Text
          variant="captionStrong"
          color="featuredMuted"
          style={{ fontVariant: ["tabular-nums"] }}
        >
          {position} of {total}
        </Text>
      )}
    </View>
  );
}

function DeckLayer({ depth }) {
  const { colors } = useAppTheme();
  return (
    <View
      style={{
        position: "absolute",
        left: depth * 12,
        right: depth * 12,
        top: depth * 10,
        bottom: 0,
        borderRadius: radius.xl,
        borderCurve: "continuous",
        backgroundColor: colors.featuredRaised,
        opacity: depth === 1 ? 0.75 : 0.4,
      }}
    />
  );
}

function SwipeLabel({ style, side, icon, label }) {
  const { colors } = useAppTheme();
  const prayed = side === "left";
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: "absolute",
          top: space.xl,
          [side]: space.xl,
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          paddingHorizontal: space.md,
          paddingVertical: 6,
          borderRadius: radius.pill,
          backgroundColor: prayed ? colors.goldBright : "rgba(255,255,255,0.9)",
          transform: [{ rotate: prayed ? "-6deg" : "6deg" }],
        },
        style,
      ]}
    >
      <Icon
        name={icon}
        size={16}
        color={prayed ? colors.onGold : "#193C33"}
        weight="bold"
      />
      <Text variant="label" color={prayed ? colors.onGold : "#193C33"}>
        {label}
      </Text>
    </Animated.View>
  );
}

function PrayedOverlay({ title }) {
  const { colors } = useAppTheme();
  const shown = useSharedValue(0);
  const check = useSharedValue(0);
  useEffect(() => {
    shown.set(withTiming(1, { duration: 220 }));
    check.set(withDelay(80, withSpring(1, springs.bouncy)));
  }, [shown, check]);
  const veil = useAnimatedStyle(() => ({ opacity: shown.value * 0.92 }));
  const medal = useAnimatedStyle(() => ({
    opacity: check.value,
    transform: [{ scale: 0.6 + 0.4 * check.value }],
  }));
  return (
    <View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={{
        position: "absolute",
        inset: 0,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Animated.View
        style={[
          { position: "absolute", inset: 0, backgroundColor: colors.featured },
          veil,
        ]}
      />
      <Animated.View
        style={[
          { alignItems: "center", gap: space.md, paddingHorizontal: space.xxl },
          medal,
        ]}
      >
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: 36,
            borderWidth: 1.5,
            borderColor: colors.featuredAccent,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "rgba(241,204,136,0.12)",
          }}
        >
          <Icon
            name="check"
            size={34}
            color={colors.featuredAccent}
            weight="bold"
          />
        </View>
        <Text variant="title" color="onFeatured" align="center">
          Amen
        </Text>
        <Text
          variant="callout"
          color="featuredMuted"
          align="center"
          numberOfLines={2}
        >
          You prayed for {title}
        </Text>
      </Animated.View>
    </View>
  );
}
