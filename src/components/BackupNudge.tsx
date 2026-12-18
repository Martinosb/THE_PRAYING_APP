import React from "react";
import { View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { radius, space } from "../design/tokens";
import { useAppTheme } from "../theme";
import { Button } from "./Button";
import { Icon } from "./Icon";
import { Text } from "./Text";

export type BackupNudgeProps = {
  /** True if the person has saved a backup before. */
  hasBackedUp: boolean;
  onBackUp: () => void;
  onLater: () => void;
};

/**
 * A quiet reminder on Today. Prayers live only on this phone, so a copy kept
 * somewhere else is the one thing that protects them from a lost phone.
 */
export function BackupNudge({ hasBackedUp, onBackUp, onLater }: BackupNudgeProps) {
  const { colors } = useAppTheme();
  return (
    <Animated.View
      entering={FadeIn.duration(320)}
      exiting={FadeOut.duration(200)}
      accessibilityRole="summary"
      style={{
        borderRadius: radius.lg,
        borderCurve: "continuous",
        padding: space.xl,
        gap: space.md,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.divider,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
        <Icon name="lock" size={16} color="gold" />
        <Text variant="overline" color="gold" style={{ flex: 1 }}>
          Keep your prayers safe
        </Text>
      </View>
      <Text variant="callout" color="muted">
        {hasBackedUp
          ? "You’ve written new prayers since your last backup. Save a fresh copy so they’re never lost."
          : "Your prayers live only on this phone. Save a copy to your own files or cloud drive, in case you ever lose it."}
      </Text>
      <View style={{ flexDirection: "row", gap: space.sm }}>
        <Button size="sm" icon="share" onPress={onBackUp}>
          Back up now
        </Button>
        <Button size="sm" variant="tertiary" onPress={onLater}>
          Not now
        </Button>
      </View>
    </Animated.View>
  );
}
