import React, { useRef, useState } from "react";
import { Modal, Platform, Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeOut, ZoomIn } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { elevation, maxContentWidth, radius, space } from "../design/tokens";
import { haptic } from "../motion/haptics";
import { useAppTheme } from "../theme";
import { Icon } from "./Icon";
import { Text } from "./Text";

/**
 * @typedef {object} MenuItem
 * @property {string} label
 * @property {string} [icon] An icon name from Icon.
 * @property {() => void} onPress
 * @property {boolean} [destructive]
 * @property {boolean} [checked]
 */

/**
 * A small popover that grows from the top-right, where its trigger lives.
 *
 * @param {object} props
 * @param {boolean} props.visible
 * @param {() => void} props.onClose
 * @param {MenuItem[]} props.items
 * @param {string} [props.title]
 * @param {number} [props.top] Distance from the top of the safe area.
 */
export function Menu({ visible, onClose, items, title = undefined, top = 56 }) {
  const { colors, scheme } = useAppTheme();
  const pending = useRef(null);
  const [shown, setShown] = useState(true);

  function choose(action = undefined) {
    pending.current = action;
    setShown(false);
    // Let the menu fade before the action runs (it may navigate).
    setTimeout(
      () => {
        onClose();
        setShown(true);
        const next = pending.current;
        pending.current = null;
        next?.();
      },
      Platform.OS === "web" ? 0 : 140,
    );
  }

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      onRequestClose={() => choose()}
      statusBarTranslucent
    >
      {shown && (
        <Animated.View
          entering={FadeIn.duration(140)}
          exiting={FadeOut.duration(120)}
          style={StyleSheet.absoluteFill}
        >
          <Pressable
            accessibilityLabel="Close menu"
            onPress={() => choose()}
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor:
                  scheme === "dark"
                    ? "rgba(0,0,0,0.35)"
                    : "rgba(16,28,23,0.12)",
              },
            ]}
          />
          <SafeAreaView pointerEvents="box-none" style={{ flex: 1 }}>
            <View
              pointerEvents="box-none"
              style={{
                width: "100%",
                maxWidth: maxContentWidth + 28,
                alignSelf: "center",
                alignItems: "flex-end",
                paddingHorizontal: space.md,
                paddingTop: top,
              }}
            >
              <Animated.View
                entering={ZoomIn.springify().duration(300).dampingRatio(0.85)}
                accessibilityViewIsModal
                onAccessibilityEscape={() => choose()}
                style={[
                  {
                    minWidth: 236,
                    maxWidth: 300,
                    borderRadius: radius.lg,
                    borderCurve: "continuous",
                    backgroundColor: colors.raised,
                    borderWidth: StyleSheet.hairlineWidth,
                    borderColor: colors.divider,
                    paddingVertical: space.xs,
                    transformOrigin: "top right",
                  },
                  elevation(3, colors, scheme),
                ]}
              >
                {!!title && (
                  <Text
                    variant="overline"
                    color="subtle"
                    style={{
                      paddingHorizontal: space.lg,
                      paddingTop: space.sm,
                      paddingBottom: space.xs,
                    }}
                  >
                    {title}
                  </Text>
                )}
                {items.map((item, index) => (
                  <Pressable
                    key={item.label}
                    accessibilityRole={
                      item.checked !== undefined ? "radio" : "menuitem"
                    }
                    accessibilityState={
                      item.checked !== undefined
                        ? { checked: item.checked }
                        : undefined
                    }
                    onPress={() => {
                      haptic.select();
                      choose(item.onPress);
                    }}
                    style={({ pressed }) => ({
                      minHeight: 48,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: space.md,
                      paddingHorizontal: space.lg,
                      backgroundColor: pressed ? colors.pressed : "transparent",
                      borderTopWidth:
                        item.destructive && index > 0
                          ? StyleSheet.hairlineWidth
                          : 0,
                      borderTopColor: colors.divider,
                    })}
                  >
                    <Text
                      variant="body"
                      color={item.destructive ? "error" : "text"}
                      style={{ flex: 1 }}
                    >
                      {item.label}
                    </Text>
                    {item.checked ? (
                      <Icon
                        name="check"
                        size={18}
                        color="accent"
                        weight="semibold"
                      />
                    ) : (
                      item.icon && (
                        <Icon
                          name={/** @type {any} */ (item.icon)}
                          size={19}
                          color={item.destructive ? "error" : "muted"}
                        />
                      )
                    )}
                  </Pressable>
                ))}
              </Animated.View>
            </View>
          </SafeAreaView>
        </Animated.View>
      )}
    </Modal>
  );
}
