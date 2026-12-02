import React, { forwardRef } from "react";
import { KeyboardAvoidingView, Platform, View } from "react-native";
import Animated, {
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  Extrapolation,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { gutter, maxContentWidth, space } from "../design/tokens";
import { useAppTheme } from "../theme";
import { HeaderButton } from "./HeaderButton";
import { Text } from "./Text";

export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}

/**
 * The frame for every full screen. A large serif title scrolls with the
 * content and hands over to a compact title in the top bar, which also
 * gains a hairline once content passes beneath it.
 *
 * @param {object} props
 * @param {string} [props.title]
 * @param {React.ReactNode} [props.overline] Small text above the large title.
 * @param {React.ReactNode} [props.subtitle] Text under the large title.
 * @param {React.ReactNode} [props.titleAccessory] Shown beside the large title.
 * @param {boolean} [props.back]
 * @param {React.ReactNode} [props.headerRight]
 * @param {React.ReactNode} [props.footer] Pinned under the scroll view.
 * @param {React.ReactNode} [props.overlay] Rendered above everything.
 * @param {React.ReactNode} props.children
 * @param {boolean} [props.largeTitle]
 * @param {number} [props.titleHandoff] Scroll distance before the compact
 *   title appears when the screen draws its own hero instead of a large title.
 * @param {any} [props.contentStyle]
 * @param {(y: number) => void} [props.onScrollY]
 * @param {any} [props.scrollProps]
 */
export const Screen = /** @type {React.ForwardRefExoticComponent<any>} */ (
  forwardRef(function Screen(
    {
      title = undefined,
      overline = undefined,
      subtitle = undefined,
      titleAccessory = undefined,
      back = false,
      headerRight = undefined,
      footer = undefined,
      overlay = undefined,
      children,
      largeTitle = true,
      titleHandoff = 0,
      contentStyle = undefined,
      scrollProps = undefined,
    },
    ref,
  ) {
    const { colors } = useAppTheme();
    const scrollY = useSharedValue(0);
    const onScroll = useAnimatedScrollHandler((event) => {
      scrollY.set(event.contentOffset.y);
    });
    const handoff = largeTitle ? 44 : titleHandoff;
    const fades = largeTitle || titleHandoff > 0;
    const compactTitle = useAnimatedStyle(() => ({
      opacity: fades
        ? interpolate(
            scrollY.value,
            [handoff, handoff + 20],
            [0, 1],
            Extrapolation.CLAMP,
          )
        : 1,
      transform: [
        {
          translateY: fades
            ? interpolate(
                scrollY.value,
                [handoff, handoff + 20],
                [6, 0],
                Extrapolation.CLAMP,
              )
            : 0,
        },
      ],
    }));
    const hairline = useAnimatedStyle(() => ({
      opacity: interpolate(scrollY.value, [0, 12], [0, 1], Extrapolation.CLAMP),
    }));
    const largeTitleStyle = useAnimatedStyle(() => ({
      opacity: interpolate(
        scrollY.value,
        [0, handoff + 10],
        [1, 0],
        Extrapolation.CLAMP,
      ),
      transform: [
        {
          scale: interpolate(
            scrollY.value,
            [-120, 0],
            [1.08, 1],
            Extrapolation.CLAMP,
          ),
        },
      ],
    }));
    const hasBar = back || headerRight || title;

    return (
      <SafeAreaView
        edges={["top"]}
        style={{ flex: 1, backgroundColor: colors.canvas }}
      >
        {hasBar && (
          <View
            style={{
              minHeight: 52,
              flexDirection: "row",
              alignItems: "center",
              paddingHorizontal: gutter - 6,
              gap: space.sm,
              width: "100%",
              maxWidth: maxContentWidth + 28,
              alignSelf: "center",
              zIndex: 2,
            }}
          >
            <View style={{ minWidth: 44, alignItems: "flex-start" }}>
              {back && (
                <HeaderButton icon="back" label="Back" onPress={goBack} />
              )}
            </View>
            <Animated.View
              style={[{ flex: 1, alignItems: "center" }, compactTitle]}
            >
              {!!title && (
                <Text
                  variant="bodyStrong"
                  numberOfLines={1}
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                >
                  {title}
                </Text>
              )}
            </Animated.View>
            <View
              style={{
                minWidth: 44,
                flexDirection: "row",
                justifyContent: "flex-end",
                gap: space.sm,
              }}
            >
              {headerRight}
            </View>
            <Animated.View
              pointerEvents="none"
              style={[
                {
                  position: "absolute",
                  left: 0,
                  right: 0,
                  bottom: 0,
                  height: 1,
                  backgroundColor: colors.divider,
                },
                hairline,
              ]}
            />
          </View>
        )}
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <Animated.ScrollView
            ref={ref}
            onScroll={onScroll}
            scrollEventThrottle={16}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={
              Platform.OS === "ios" ? "interactive" : "on-drag"
            }
            showsVerticalScrollIndicator={false}
            contentInsetAdjustmentBehavior="automatic"
            {...scrollProps}
            contentContainerStyle={[
              {
                paddingHorizontal: gutter,
                paddingTop: hasBar ? space.xs : space.xl,
                paddingBottom: space.giant + space.xxl,
                gap: space.xl,
                width: "100%",
                maxWidth: maxContentWidth,
                alignSelf: "center",
              },
              contentStyle,
            ]}
          >
            {largeTitle && (!!title || !!overline) && (
              <Animated.View
                style={[
                  { gap: space.xs, transformOrigin: "left" },
                  largeTitleStyle,
                ]}
              >
                {!!overline &&
                  (typeof overline === "string" ? (
                    <Text variant="overline" color="muted">
                      {overline}
                    </Text>
                  ) : (
                    overline
                  ))}
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: space.md,
                  }}
                >
                  {!!title && (
                    <Text
                      accessibilityRole="header"
                      variant="display"
                      style={{ flex: 1 }}
                    >
                      {title}
                    </Text>
                  )}
                  {titleAccessory}
                </View>
                {!!subtitle &&
                  (typeof subtitle === "string" ? (
                    <Text variant="callout" color="muted">
                      {subtitle}
                    </Text>
                  ) : (
                    subtitle
                  ))}
              </Animated.View>
            )}
            {children}
          </Animated.ScrollView>
          {footer && (
            <SafeAreaView
              edges={["bottom"]}
              style={{ backgroundColor: colors.canvas }}
            >
              {footer}
            </SafeAreaView>
          )}
        </KeyboardAvoidingView>
        {overlay}
      </SafeAreaView>
    );
  })
);
