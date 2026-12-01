import React from "react";
import { Stack } from "expo-router";
import { useUI } from "./ui";

export function BookStack({ segment }) {
  const { c } = useUI();
  return (
    <Stack
      id={segment}
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: c.canvas },
      }}
    />
  );
}
