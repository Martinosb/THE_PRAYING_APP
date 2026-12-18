import React, { forwardRef } from "react";
import { Pressable, View, type PressableProps } from "react-native";
import { TabList, TabSlot, TabTrigger, Tabs } from "expo-router/ui";
import Animated, { ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon, type IconName } from "./components/Icon";
import { Text } from "./components/Text";
import { radius, space } from "./design/tokens";
import { haptic } from "./motion/haptics";
import { useAppTheme } from "./theme";

const tabs: {
  name: string;
  href: string;
  label: string;
  icon: IconName;
}[] = [
  { name: "today", href: "/", label: "Today", icon: "sun" },
  { name: "requests", href: "/requests", label: "Requests", icon: "book" },
  { name: "journey", href: "/journey", label: "Journey", icon: "flame" },
  { name: "settings", href: "/settings", label: "Settings", icon: "settings" },
];

// Web has no system tab bar, so it gets one in the app's own style: a
// floating bar whose selection pill glides between tabs.
export default function BookNavigation() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  return (
    <Tabs style={{ flex: 1, backgroundColor: colors.canvas }}>
      <TabSlot style={{ flex: 1 }} />
      <TabList asChild>
        <View
          accessibilityRole="tablist"
          style={{
            flexDirection: "row",
            justifyContent: "center",
            gap: space.xs,
            paddingTop: space.sm,
            paddingBottom: Math.max(insets.bottom, space.sm),
            paddingHorizontal: space.sm,
            backgroundColor: colors.surface,
            borderTopWidth: 1,
            borderColor: colors.divider,
          }}
        >
          {tabs.map((tab) => (
            <TabTrigger
              key={tab.name}
              name={tab.name}
              href={(tab.href as any)}
              asChild
            >
              <TabButton icon={tab.icon} label={tab.label} />
            </TabTrigger>
          ))}
        </View>
      </TabList>
    </Tabs>
  );
}

type TabButtonProps = Omit<PressableProps, "children" | "style"> & {
  icon: IconName;
  label: string;
  /** Injected by the router's TabTrigger. */
  isFocused?: boolean;
};

const TabButton = forwardRef<React.ComponentRef<typeof Pressable>, TabButtonProps>(function TabButton(
  { icon, label, isFocused = false, onPress = undefined, ...props },
  ref,
) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      ref={ref}
      {...props}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      aria-selected={isFocused}
      onPress={(event) => {
        if (!isFocused) haptic.select();
        onPress?.(event);
      }}
      style={{
        flex: 1,
        maxWidth: 120,
        alignItems: "center",
        gap: 2,
        minHeight: 52,
        justifyContent: "center",
      }}
    >
      <View
        style={{
          width: 60,
          height: 30,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {isFocused && (
          <Animated.View
            entering={ZoomIn.springify().duration(320).dampingRatio(0.8)}
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: radius.pill,
              backgroundColor: colors.selection,
            }}
          />
        )}
        <Icon
          name={icon}
          size={21}
          filled={isFocused}
          color={isFocused ? "accent" : "subtle"}
        />
      </View>
      <Text
        variant="captionStrong"
        color={isFocused ? "accent" : "subtle"}
        style={{ fontSize: 12 }}
      >
        {label}
      </Text>
    </Pressable>
  );
});
