import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AccessibilityInfo, Platform, Pressable, View } from "react-native";
import Animated, {
  FadeOutDown,
  SlideInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import { scheduleOnRN } from "react-native-worklets";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  elevation,
  maxContentWidth,
  radius,
  space,
  springs,
} from "../design/tokens";
import { haptic } from "../motion/haptics";
import { useAppTheme } from "../theme";
import { Icon } from "./Icon";
import { Text } from "./Text";

/**
 * @typedef {object} ToastOptions
 * @property {string} message
 * @property {import("./Icon").IconName} [icon]
 * @property {"neutral" | "success" | "error"} [tone]
 * @property {{ label: string, onPress: () => void }} [action]
 * @property {number} [duration]
 */

const ToastContext = createContext(
  /** @type {{ show: (options: ToastOptions) => void, hide: () => void }} */ (
    null
  ),
);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(
    /** @type {(ToastOptions & { id: number }) | null} */ (null),
  );
  const timer = useRef(null);
  const counter = useRef(0);

  const hide = useCallback(() => {
    clearTimeout(timer.current);
    setToast(null);
  }, []);

  const show = useCallback(
    (options) => {
      clearTimeout(timer.current);
      counter.current += 1;
      setToast({ ...options, id: counter.current });
      AccessibilityInfo.announceForAccessibility?.(
        options.action
          ? `${options.message}. ${options.action.label} available.`
          : options.message,
      );
      if (options.tone === "error") haptic.error();
      timer.current = setTimeout(
        hide,
        options.duration ?? (options.action ? 5000 : 3000),
      );
    },
    [hide],
  );

  useEffect(() => () => clearTimeout(timer.current), []);
  const value = useMemo(() => ({ show, hide }), [show, hide]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast && <ToastView key={toast.id} toast={toast} onDismiss={hide} />}
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

function ToastView({ toast, onDismiss }) {
  const { colors, scheme } = useAppTheme();
  const insets = useSafeAreaInsets();
  const drag = useSharedValue(0);
  const pan = usePanGesture({
    activeOffsetY: 6,
    onUpdate: (event) => {
      drag.set(Math.max(-8, event.translationY));
    },
    onDeactivate: (event) => {
      if (event.translationY > 36 || event.velocityY > 500) {
        drag.set(withTiming(140, { duration: 160 }));
        scheduleOnRN(onDismiss);
      } else {
        drag.set(withSpring(0, springs.snappy));
      }
    },
  });
  const dragStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: drag.value }],
    opacity: 1 - Math.min(0.6, Math.max(0, drag.value) / 160),
  }));
  const iconName =
    toast.icon ??
    (toast.tone === "error"
      ? "close"
      : toast.tone === "success"
        ? "check"
        : undefined);
  const bottom = insets.bottom + (Platform.OS === "web" ? 84 : 72);

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom,
        alignItems: "center",
        paddingHorizontal: space.lg,
      }}
    >
      <Animated.View
        entering={SlideInDown.springify().duration(420).dampingRatio(0.82)}
        exiting={FadeOutDown.duration(180)}
        style={{ width: "100%", alignItems: "center" }}
      >
        <GestureDetector gesture={pan}>
          <Animated.View
            accessibilityLiveRegion="polite"
            style={[
              {
                width: "100%",
                maxWidth: maxContentWidth - 40,
                minHeight: 52,
                borderRadius: radius.md,
                borderCurve: "continuous",
                backgroundColor: colors.toast,
                flexDirection: "row",
                alignItems: "center",
                paddingLeft: space.lg,
                paddingRight: toast.action ? space.xs : space.lg,
                gap: space.md,
              },
              elevation(3, colors, scheme),
              dragStyle,
            ]}
          >
            {iconName && (
              <View
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 12,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor:
                    toast.tone === "error" ? colors.error : colors.goldBright,
                }}
              >
                <Icon
                  name={iconName}
                  size={15}
                  color={colors.onGold}
                  weight="bold"
                />
              </View>
            )}
            <Text
              variant="callout"
              color={colors.onToast}
              style={{ flex: 1, paddingVertical: space.md }}
            >
              {toast.message}
            </Text>
            {toast.action && (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  haptic.tap();
                  onDismiss();
                  toast.action.onPress();
                }}
                style={({ pressed }) => ({
                  minHeight: 44,
                  paddingHorizontal: space.md,
                  justifyContent: "center",
                  borderRadius: radius.sm,
                  backgroundColor: pressed
                    ? "rgba(128,128,128,0.18)"
                    : "transparent",
                })}
              >
                <Text variant="label" color="toastAction">
                  {toast.action.label}
                </Text>
              </Pressable>
            )}
          </Animated.View>
        </GestureDetector>
      </Animated.View>
    </View>
  );
}
