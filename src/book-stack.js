import React from "react";
import { Platform } from "react-native";
import { Stack } from "expo-router";
import { useAppTheme } from "./theme";

export function BookStack({ segment }) {
  const { colors } = useAppTheme();
  return (
    <Stack
      id={segment}
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.canvas },
        animation: Platform.OS === "android" ? "slide_from_right" : "default",
      }}
    />
  );
}
