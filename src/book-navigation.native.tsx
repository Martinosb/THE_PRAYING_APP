import React from "react";
import { NativeTabs } from "expo-router/native-tabs";
import { useAppTheme } from "./theme";

export default function BookNavigation() {
  const { colors, scheme } = useAppTheme();
  return (
    <NativeTabs
      tintColor={colors.accent}
      iconColor={{ default: colors.subtle, selected: colors.accent }}
      labelStyle={{
        default: { color: colors.subtle },
        selected: { color: colors.accent },
      }}
      backgroundColor={colors.surface}
      indicatorColor={colors.selection}
      rippleColor={colors.pressed}
      labelVisibilityMode="labeled"
      blurEffect={
        scheme === "dark"
          ? "systemChromeMaterialDark"
          : "systemChromeMaterialLight"
      }
      disableTransparentOnScrollEdge
    >
      <NativeTabs.Trigger name="(today)">
        <NativeTabs.Trigger.Icon
          sf={{ default: "sun.horizon", selected: "sun.horizon.fill" }}
          md="wb_twilight"
        />
        <NativeTabs.Trigger.Label>Today</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(requests)">
        <NativeTabs.Trigger.Icon
          sf={{ default: "book.closed", selected: "book.closed.fill" }}
          md="menu_book"
        />
        <NativeTabs.Trigger.Label>Requests</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(journey)">
        <NativeTabs.Trigger.Icon
          sf={{ default: "flame", selected: "flame.fill" }}
          md="local_fire_department"
        />
        <NativeTabs.Trigger.Label>Journey</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Icon
          sf={{ default: "gearshape", selected: "gearshape.fill" }}
          md="settings"
        />
        <NativeTabs.Trigger.Label>Settings</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
