import React, { useEffect } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import { scheduleOnRN } from "react-native-worklets";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, Stack } from "expo-router";
import {
  gutter,
  maxContentWidth,
  radius,
  space,
  springs,
} from "./design/tokens";
import { useAppTheme } from "./theme";
import { Button } from "./components/Button";
import { HeaderButton } from "./components/HeaderButton";
import { Text } from "./components/Text";

export function closeSheet() {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}

/**
 * The shell for every form. iOS presents a native sheet; Android and web get
 * a sheet that springs up, can be dragged down to close, and dims the page.
 *
 * @param {object} props
 * @param {string} props.title
 * @param {React.ReactNode} props.children
 * @param {() => void} [props.onSave]
 * @param {string} [props.saveLabel]
 * @param {boolean} [props.saveDisabled]
 * @param {boolean} [props.busy]
 * @param {boolean} [props.compact]
 */
export function FormSheet({
  title,
  children,
  onSave = undefined,
  saveLabel = "Save",
  saveDisabled = false,
  busy = false,
  compact = false,
}) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const isIOS = Platform.OS === "ios";

  const header = (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: space.sm,
        paddingHorizontal: gutter - 6,
        paddingTop: isIOS ? space.lg : space.xs,
        paddingBottom: space.sm,
      }}
    >
      <HeaderButton
        icon="close"
        label="Close"
        onPress={closeSheet}
        disabled={busy}
      />
      <Text
        accessibilityRole="header"
        variant="bodyStrong"
        align="center"
        numberOfLines={1}
        style={{ flex: 1 }}
      >
        {title}
      </Text>
      <View style={{ minWidth: 44, alignItems: "flex-end" }}>
        {onSave && (
          <Button
            size="sm"
            onPress={onSave}
            disabled={saveDisabled}
            loading={busy}
            haptic={null}
            testID="sheet-save"
            style={{ minHeight: 38, borderRadius: radius.pill }}
          >
            {saveLabel}
          </Button>
        )}
      </View>
    </View>
  );

  const body = (
    <ScrollView
      style={{ flex: 1 }}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={isIOS ? "interactive" : "on-drag"}
      automaticallyAdjustKeyboardInsets={isIOS}
      contentInsetAdjustmentBehavior={isIOS ? "automatic" : "never"}
      contentContainerStyle={{
        paddingHorizontal: gutter,
        paddingTop: space.md,
        paddingBottom: Math.max(insets.bottom, space.xl) + space.xl,
        gap: space.xl,
        width: "100%",
        maxWidth: maxContentWidth,
        alignSelf: "center",
      }}
    >
      {children}
    </ScrollView>
  );

  if (isIOS)
    return (
      <View
        style={{ flex: 1, backgroundColor: colors.surface }}
        accessibilityViewIsModal
      >
        <Stack.Screen options={{ gestureEnabled: !busy }} />
        {header}
        {body}
      </View>
    );

  return (
    <DragSheet
      height={height * (compact ? 0.72 : 0.9)}
      busy={busy}
      header={header}
    >
      {body}
    </DragSheet>
  );
}

function DragSheet({ height, busy, header, children }) {
  const { colors } = useAppTheme();
  const offset = useSharedValue(height);
  const dim = useSharedValue(0);

  useEffect(() => {
    offset.set(withSpring(0, springs.gentle));
    dim.set(withTiming(1, { duration: 220 }));
  }, [offset, dim]);

  function dismiss() {
    if (busy) return;
    offset.set(withTiming(height, { duration: 200 }));
    dim.set(withTiming(0, { duration: 200 }));
    setTimeout(closeSheet, 190);
  }

  const pan = usePanGesture({
    activeOffsetY: 8,
    enabled: !busy,
    onUpdate: (event) => {
      offset.set(Math.max(0, event.translationY));
      dim.set(1 - Math.min(1, Math.max(0, event.translationY) / height));
    },
    onDeactivate: (event) => {
      if (event.translationY > height * 0.25 || event.velocityY > 900)
        scheduleOnRN(dismiss);
      else {
        offset.set(withSpring(0, springs.snappy));
        dim.set(withTiming(1, { duration: 160 }));
      }
    },
  });

  const sheet = useAnimatedStyle(() => ({
    transform: [{ translateY: offset.value }],
  }));
  const scrim = useAnimatedStyle(() => ({ opacity: dim.value }));

  return (
    <View style={{ flex: 1, justifyContent: "flex-end" }}>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: colors.scrim },
          scrim,
        ]}
      >
        <Pressable
          accessibilityLabel="Close"
          onPress={dismiss}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      <Animated.View
        role="dialog"
        aria-modal
        accessibilityViewIsModal
        style={[
          {
            height,
            backgroundColor: colors.surface,
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
            overflow: "hidden",
            width: "100%",
            maxWidth: maxContentWidth + 60,
            alignSelf: "center",
          },
          sheet,
        ]}
      >
        <GestureDetector gesture={pan}>
          <View>
            <View
              style={{
                alignItems: "center",
                paddingTop: space.sm,
                paddingBottom: space.xs,
              }}
            >
              <View
                style={{
                  width: 40,
                  height: 5,
                  borderRadius: 3,
                  backgroundColor: colors.outline,
                }}
              />
            </View>
            {header}
          </View>
        </GestureDetector>
        {children}
      </Animated.View>
    </View>
  );
}

/** A small, quiet label above a group of controls. */
export function FormLabel({ children }) {
  return (
    <Text variant="captionStrong" color="muted">
      {children}
    </Text>
  );
}
