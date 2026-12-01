import React, { useRef } from "react";
import { Pressable, View } from "react-native";
import Animated, {
  Extrapolation,
  FadeIn,
  FadeOut,
  ZoomIn,
  interpolate,
  useAnimatedStyle,
} from "react-native-reanimated";
import Swipeable from "react-native-gesture-handler/ReanimatedSwipeable";
import { radius, space } from "../design/tokens";
import { haptic } from "../motion/haptics";
import { listLayout, nativeOnly } from "../motion/layout";
import { useAppTheme } from "../theme";
import { Icon } from "./Icon";
import { PressableScale } from "./PressableScale";
import { Text } from "./Text";

/**
 * One prayer request in a list.
 *
 * @param {object} props
 * @param {any} props.request
 * @param {string} [props.color] Category colour.
 * @param {string} [props.meta]
 * @param {string} [props.detail]
 * @param {boolean} [props.prayedToday]
 * @param {boolean} [props.pinned]
 * @param {"answered" | "archived" | null} [props.badge]
 * @param {() => void} props.onPress
 * @param {() => void} [props.onPrayed] Enables swipe right to pray.
 * @param {() => void} [props.onPin]
 * @param {() => void} [props.onArchive]
 * @param {boolean} [props.divider]
 * @param {number} [props.index]
 */
export function RequestRow({
  request,
  color = undefined,
  meta = undefined,
  detail = undefined,
  prayedToday = false,
  pinned = false,
  badge = null,
  onPress,
  onPrayed = undefined,
  onPin = undefined,
  onArchive = undefined,
  divider = false,
  index = 0,
}) {
  const { colors } = useAppTheme();
  const swipeable = useRef(null);
  const canPray = !!onPrayed && !prayedToday && request.status === "active";
  const hasRight = !!onPin || !!onArchive;
  const label = [
    request.title,
    prayedToday ? "prayed today" : null,
    pinned ? "pinned" : null,
    badge,
    meta,
  ]
    .filter(Boolean)
    .join(", ");

  const content = (
    <PressableScale
      onPress={onPress}
      haptic={null}
      scaleTo={0.985}
      accessibilityLabel={label}
      accessibilityHint="Opens the request"
      accessibilityActions={[
        ...(canPray ? [{ name: "prayed", label: "Mark as prayed" }] : []),
        ...(onPin
          ? [{ name: "pin", label: pinned ? "Unpin" : "Pin to Today" }]
          : []),
        ...(onArchive ? [{ name: "archive", label: "Archive" }] : []),
      ]}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === "prayed") onPrayed?.();
        if (event.nativeEvent.actionName === "pin") onPin?.();
        if (event.nativeEvent.actionName === "archive") onArchive?.();
      }}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: space.md,
        paddingVertical: space.md + 2,
        paddingHorizontal: space.lg,
        minHeight: 64,
        backgroundColor: pressed ? colors.pressed : colors.surface,
      })}
    >
      <View
        style={{
          width: 10,
          height: 10,
          borderRadius: 5,
          backgroundColor: color ?? colors.outline,
          alignSelf: "flex-start",
          marginTop: 7,
        }}
      />
      <View style={{ flex: 1, gap: 3 }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: space.xs + 2,
          }}
        >
          <Text
            variant="bodyStrong"
            numberOfLines={2}
            style={{ flexShrink: 1 }}
          >
            {request.title}
          </Text>
          {pinned && (
            <Animated.View
              entering={nativeOnly(
                ZoomIn.springify().duration(420).dampingRatio(0.55),
              )}
            >
              <Icon
                name="pin"
                size={13}
                color="gold"
                filled
                style={{ transform: [{ rotate: "-20deg" }] }}
              />
            </Animated.View>
          )}
        </View>
        {!!detail && (
          <Text variant="callout" color="muted" numberOfLines={1}>
            {detail}
          </Text>
        )}
        {(!!meta || !!badge) && (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: space.sm,
              flexWrap: "wrap",
            }}
          >
            {!!badge && <StatusBadge status={badge} />}
            {!!meta && (
              <Text variant="caption" color="subtle">
                {meta}
              </Text>
            )}
          </View>
        )}
      </View>
      {prayedToday ? (
        <View
          style={{
            width: 26,
            height: 26,
            borderRadius: 13,
            backgroundColor: colors.goldSoft,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon name="check" size={15} color="gold" weight="bold" />
        </View>
      ) : (
        <Icon name="chevronRight" size={16} color="subtle" />
      )}
    </PressableScale>
  );

  return (
    <Animated.View
      entering={FadeIn.duration(220).delay(Math.min(index, 8) * 28)}
      exiting={FadeOut.duration(160)}
      layout={listLayout}
      style={
        divider
          ? { borderTopWidth: 1, borderTopColor: colors.divider }
          : undefined
      }
    >
      {canPray || hasRight ? (
        <Swipeable
          ref={swipeable}
          friction={1.6}
          overshootFriction={8}
          leftThreshold={72}
          rightThreshold={56}
          dragOffsetFromLeft={14}
          renderLeftActions={
            canPray
              ? (progress) => <PrayedAction progress={progress} />
              : undefined
          }
          renderRightActions={
            hasRight
              ? () => (
                  <View style={{ flexDirection: "row" }}>
                    {onPin && (
                      <SwipeButton
                        icon="pin"
                        label={pinned ? "Unpin" : "Pin"}
                        tone="selection"
                        onPress={() => {
                          swipeable.current?.close();
                          onPin();
                        }}
                      />
                    )}
                    {onArchive && (
                      <SwipeButton
                        icon="archive"
                        label="Archive"
                        tone="sunken"
                        onPress={() => {
                          swipeable.current?.close();
                          onArchive();
                        }}
                      />
                    )}
                  </View>
                )
              : undefined
          }
          onSwipeableWillOpen={(direction) => {
            if (direction === "right" && canPray) {
              haptic.firm();
              onPrayed();
              setTimeout(() => swipeable.current?.close(), 160);
            } else haptic.tap();
          }}
        >
          {content}
        </Swipeable>
      ) : (
        content
      )}
    </Animated.View>
  );
}

function PrayedAction({ progress }) {
  const { colors } = useAppTheme();
  const iconStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale: interpolate(
          progress.value,
          [0, 1, 1.4],
          [0.6, 1, 1.15],
          Extrapolation.CLAMP,
        ),
      },
    ],
    opacity: interpolate(
      progress.value,
      [0, 0.4, 1],
      [0, 0.6, 1],
      Extrapolation.CLAMP,
    ),
  }));
  return (
    <View
      style={{
        width: 96,
        backgroundColor: colors.goldBright,
        justifyContent: "center",
        paddingLeft: space.xl,
      }}
    >
      <Animated.View
        style={[
          { alignItems: "center", gap: 2, alignSelf: "flex-start" },
          iconStyle,
        ]}
      >
        <Icon name="check" size={22} color={colors.onGold} weight="bold" />
        <Text variant="captionStrong" color={colors.onGold}>
          Prayed
        </Text>
      </Animated.View>
    </View>
  );
}

function SwipeButton({ icon, label, tone, onPress }) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={({ pressed }) => ({
        width: 78,
        alignItems: "center",
        justifyContent: "center",
        gap: 3,
        backgroundColor: pressed ? colors.pressed : colors[tone],
      })}
    >
      <Icon name={icon} size={20} color="text" />
      <Text variant="captionStrong">{label}</Text>
    </Pressable>
  );
}

export function StatusBadge({ status }) {
  const { colors } = useAppTheme();
  const answered = status === "answered";
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        paddingHorizontal: space.sm,
        paddingVertical: 2,
        borderRadius: radius.pill,
        backgroundColor: answered ? colors.goldSoft : colors.selection,
      }}
    >
      <Icon
        name={answered ? "answered" : "archive"}
        size={12}
        color={answered ? "gold" : "muted"}
      />
      <Text
        variant="captionStrong"
        color={answered ? "gold" : "muted"}
        style={{ fontSize: 12 }}
      >
        {answered ? "Answered" : "Archived"}
      </Text>
    </View>
  );
}

/** Rows grouped on one rounded surface, iOS inset-list style. */
export function RowGroup({ children, style = undefined }) {
  const { colors } = useAppTheme();
  return (
    <View
      style={[
        {
          borderRadius: radius.lg,
          borderCurve: "continuous",
          overflow: "hidden",
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.divider,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
