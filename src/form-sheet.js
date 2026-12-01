import React from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, Stack } from "expo-router";
import { SheetClose } from "./sheet-close";
import { T, useUI } from "./ui";

export function FormSheet({ title, children, busy = false, compact = false }) {
  const { c, s } = useUI();
  const insets = useSafeAreaInsets();
  const isIOS = Platform.OS === "ios";

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }

  const form = (
    <ScrollView
      style={{ flex: 1 }}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={isIOS ? "interactive" : "on-drag"}
      automaticallyAdjustKeyboardInsets={isIOS}
      contentInsetAdjustmentBehavior={isIOS ? "automatic" : "never"}
      contentContainerStyle={[
        s.page,
        {
          gap: 14,
          paddingTop: 24,
          paddingBottom: isIOS ? 20 : Math.max(insets.bottom, 20),
        },
      ]}
      role={isIOS ? "dialog" : undefined}
      aria-modal={isIOS ? true : undefined}
      accessibilityLabel={isIOS ? title : undefined}
    >
      <View style={s.row}>
        {isIOS && <SheetClose disabled={busy} onPress={close} />}
        <T
          accessibilityRole="header"
          style={[
            s.heading,
            { flex: 1 },
            isIOS && { fontSize: 22, lineHeight: 27, textAlign: "center" },
          ]}
        >
          {title}
        </T>
        {isIOS ? (
          <View style={{ width: 48 }} />
        ) : (
          <SheetClose disabled={busy} onPress={close} />
        )}
      </View>
      {children}
    </ScrollView>
  );

  if (isIOS) {
    return (
      <>
        <Stack.Screen options={{ gestureEnabled: !busy }} />
        {form}
      </>
    );
  }

  return (
    <View
      style={{
        flex: 1,
        justifyContent: "flex-end",
        backgroundColor: "rgba(0,0,0,0.42)",
      }}
    >
      <Pressable
        accessible={false}
        disabled={busy}
        onPress={close}
        style={StyleSheet.absoluteFill}
      />
      <View
        role="dialog"
        aria-modal
        accessibilityLabel={title}
        accessibilityViewIsModal
        style={{
          height: compact ? "65%" : "85%",
          backgroundColor: c.surface,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          overflow: "hidden",
        }}
      >
        {form}
      </View>
    </View>
  );
}
