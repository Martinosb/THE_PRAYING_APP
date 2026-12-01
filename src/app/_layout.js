import React from "react";
import { Platform, View } from "react-native";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Provider } from "../context";
import { AppThemeProvider } from "../theme";
import { useUI } from "../ui";

export default function Layout() {
  return (
    <AppThemeProvider>
      <Navigation />
    </AppThemeProvider>
  );
}

function Navigation() {
  const { c, s, scheme } = useUI();
  const base = scheme === "dark" ? DarkTheme : DefaultTheme;
  return (
    <ThemeProvider
      value={{
        ...base,
        colors: {
          ...base.colors,
          background: c.canvas,
          card: c.surface,
          text: c.text,
          border: c.divider,
          primary: c.accent,
          notification: c.error,
        },
      }}
    >
      <View style={s.body}>
        <StatusBar style={scheme === "dark" ? "light" : "dark"} />
        <Provider>
          <Stack
            id="prayer"
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: c.canvas },
            }}
          >
            <Stack.Screen name="(book)" />
            {["new", "scripture", "session"].map((name) => (
              <Stack.Screen
                key={name}
                name={name}
                options={
                  Platform.OS === "ios"
                    ? {
                        presentation: "formSheet",
                        sheetAllowedDetents: [
                          name === "scripture" ? 0.65 : 0.85,
                          1,
                        ],
                        sheetGrabberVisible: true,
                        contentStyle: { backgroundColor: c.surface },
                      }
                    : {
                        presentation: "transparentModal",
                        animation: "fade_from_bottom",
                        contentStyle: { backgroundColor: "transparent" },
                      }
                }
              />
            ))}
          </Stack>
        </Provider>
      </View>
    </ThemeProvider>
  );
}
