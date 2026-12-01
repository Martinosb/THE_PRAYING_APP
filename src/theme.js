import React, {
  createContext,
  useContext,
  useLayoutEffect,
  useState,
} from "react";
import { Appearance, Platform, useColorScheme } from "react-native";
import { setBackgroundColorAsync } from "expo-system-ui";
import storage from "./storage";

const preferenceKey = "appearance";
export const appearanceOptions = /** @type {const} */ ([
  "system",
  "light",
  "dark",
]);

/** @typedef {(typeof appearanceOptions)[number]} AppearancePreference */

export const palettes = {
  light: {
    canvas: "#F8F5EB",
    surface: "#FFFDF6",
    text: "#193C33",
    muted: "#53675B",
    divider: "#DADBCD",
    outline: "#78877A",
    selection: "#E7EBDD",
    accent: "#193C33",
    onAccent: "#FFFDF6",
    featured: "#193C33",
    onFeatured: "#FFFDF6",
    featuredMuted: "#E2E9DB",
    featuredAccent: "#F1CC88",
    featuredAction: "#FFFDF6",
    featuredActionText: "#193C33",
    textSelection: "#ADC2AF",
    error: "#893B2C",
    chartTrack: "#78877A",
  },
  dark: {
    canvas: "#141715",
    surface: "#1E241F",
    text: "#F3EEE3",
    muted: "#BCC6BA",
    divider: "#37433B",
    outline: "#758477",
    selection: "#2B3931",
    accent: "#E8C992",
    onAccent: "#241D13",
    featured: "#24382D",
    onFeatured: "#F8F2E7",
    featuredMuted: "#CBD8CA",
    featuredAccent: "#E8C992",
    featuredAction: "#E8C992",
    featuredActionText: "#241D13",
    textSelection: "#566D5A",
    error: "#FFB4A5",
    chartTrack: "#69776C",
  },
};

const ThemeContext = createContext(null);

/** @returns {AppearancePreference} */
function readPreference() {
  try {
    const value = storage.getItemSync(preferenceKey);
    if (value === "light" || value === "dark") return value;
  } catch {
    // Follow the system if local storage is unavailable.
  }
  return "system";
}

export function AppThemeProvider({ children }) {
  const [preference, setPreference] = useState(readPreference);
  const system = useColorScheme();
  const scheme =
    preference === "system"
      ? system === "dark"
        ? "dark"
        : "light"
      : preference;
  const colors = palettes[scheme];

  useLayoutEffect(() => {
    if (Platform.OS !== "web")
      Appearance.setColorScheme(preference === "system" ? "auto" : preference);
  }, [preference]);

  useLayoutEffect(() => {
    if (Platform.OS === "web")
      document.documentElement.style.colorScheme = scheme;
    setBackgroundColorAsync(colors.canvas).catch(() => {});
  }, [colors.canvas, scheme]);

  /** @param {AppearancePreference} value */
  function selectAppearance(value) {
    if (preference === value) return;
    storage.setItemSync(preferenceKey, value);
    setPreference(value);
  }

  return (
    <ThemeContext.Provider
      value={{ colors, scheme, preference, selectAppearance }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useAppTheme() {
  return useContext(ThemeContext);
}
