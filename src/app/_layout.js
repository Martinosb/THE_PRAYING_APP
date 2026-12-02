import React, { useEffect } from "react";
import { Platform } from "react-native";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Provider } from "../context";
import { AppThemeProvider, useAppTheme } from "../theme";
import { PrefsProvider, usePrefs } from "../prefs";
import { useAppFonts } from "../design/fonts";
import { ToastProvider } from "../components/Toast";
import { ReminderScheduler, useNotificationRouting } from "../reminders";
import { MilestoneWatcher } from "../habits/milestone-watcher";

SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions({ duration: 350, fade: true });

export default function Layout() {
  const fontsReady = useAppFonts();
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AppThemeProvider>
        <PrefsProvider>{fontsReady ? <Navigation /> : null}</PrefsProvider>
      </AppThemeProvider>
    </GestureHandlerRootView>
  );
}

function sheet(colors, detents) {
  return Platform.OS === "ios"
    ? {
        presentation: /** @type {const} */ ("formSheet"),
        sheetAllowedDetents: detents,
        sheetGrabberVisible: true,
        sheetCornerRadius: 28,
        contentStyle: { backgroundColor: colors.surface },
      }
    : {
        presentation: /** @type {const} */ ("transparentModal"),
        animation: /** @type {const} */ ("fade"),
        animationDuration: 200,
        contentStyle: { backgroundColor: "transparent" },
      };
}

function Navigation() {
  const { colors, scheme } = useAppTheme();
  const { prefs } = usePrefs();
  const base = scheme === "dark" ? DarkTheme : DefaultTheme;
  useNotificationRouting();
  return (
    <ThemeProvider
      value={{
        ...base,
        colors: {
          ...base.colors,
          background: colors.canvas,
          card: colors.surface,
          text: colors.text,
          border: colors.divider,
          primary: colors.accent,
          notification: colors.error,
        },
      }}
    >
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      <Provider>
        <ToastProvider>
          <SplashGate />
          <ReminderScheduler />
          <MilestoneWatcher />
          <Stack
            id="prayer"
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.canvas },
              animation:
                Platform.OS === "android" ? "slide_from_right" : "default",
            }}
          >
            <Stack.Protected guard={!prefs.onboarded}>
              <Stack.Screen
                name="onboarding"
                options={{ animation: "fade", gestureEnabled: false }}
              />
            </Stack.Protected>
            <Stack.Protected guard={prefs.onboarded}>
              <Stack.Screen name="(book)" options={{ animation: "fade" }} />
              <Stack.Screen name="new" options={sheet(colors, [0.9, 1])} />
              <Stack.Screen name="session" options={sheet(colors, [0.85, 1])} />
              <Stack.Screen
                name="scripture"
                options={sheet(colors, [0.7, 1])}
              />
              <Stack.Screen name="category" options={sheet(colors, [0.9, 1])} />
              <Stack.Screen name="answered" options={sheet(colors, [0.8, 1])} />
              <Stack.Screen
                name="quick-add"
                options={sheet(colors, [0.9, 1])}
              />
              <Stack.Screen
                name="help-pray"
                options={sheet(colors, [0.9, 1])}
              />
              <Stack.Screen name="categories" />
              <Stack.Screen name="testimonies" />
              <Stack.Screen
                name="pray"
                options={{
                  presentation: "fullScreenModal",
                  animation: "fade",
                  gestureEnabled: false,
                  contentStyle: { backgroundColor: colors.featured },
                }}
              />
              <Stack.Screen
                name="celebrate"
                options={{
                  presentation: "transparentModal",
                  animation: "fade",
                  contentStyle: { backgroundColor: "transparent" },
                }}
              />
            </Stack.Protected>
            <Stack.Screen name="auth-callback" />
          </Stack>
        </ToastProvider>
      </Provider>
    </ThemeProvider>
  );
}

// Rendered once the account session is known and fonts are ready, so the
// splash screen hands over to a fully drawn interface.
function SplashGate() {
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);
  return null;
}
