import React, { useEffect, useState } from "react";
import { AccessibilityInfo, Pressable, StyleSheet, View } from "react-native";
import {
  GlassView,
  isGlassEffectAPIAvailable,
  isLiquidGlassAvailable,
} from "expo-glass-effect";
import { T, useUI } from "./ui";

export function SheetClose({ disabled, onPress }) {
  const { c, scheme } = useUI();
  const [reduceTransparency, setReduceTransparency] = useState(true);

  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceTransparencyEnabled()
      .then((value) => {
        if (mounted) setReduceTransparency(value);
      })
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener(
      "reduceTransparencyChanged",
      setReduceTransparency,
    );
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  const control = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Cancel"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.control, disabled && { opacity: 0.5 }]}
    >
      <T allowFontScaling={false} style={{ color: c.text, fontSize: 24 }}>×</T>
    </Pressable>
  );

  if (reduceTransparency || !isGlassEffectAPIAvailable() || !isLiquidGlassAvailable()) {
    return (
      <View style={[styles.shape, { backgroundColor: c.selection }]}>
        {control}
      </View>
    );
  }

  return (
    <GlassView
      glassEffectStyle="regular"
      isInteractive={!disabled}
      colorScheme={scheme}
      style={styles.shape}
    >
      {control}
    </GlassView>
  );
}

const styles = StyleSheet.create({
  shape: { borderRadius: 24 },
  control: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
});
