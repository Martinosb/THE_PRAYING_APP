import React, {
  createContext,
  useContext,
  useLayoutEffect,
  useMemo,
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

// Every colour the interface uses. Screens never hard-code a hex value; they
// read one of these roles so light and dark stay in step.
export const palettes = {
  light: {
    canvas: "#F8F5EB",
    sunken: "#EFEBDE",
    surface: "#FFFDF6",
    raised: "#FFFFFF",
    text: "#193C33",
    muted: "#53675B",
    subtle: "#748378",
    divider: "#E2E0D2",
    outline: "#B9BFAF",
    strongOutline: "#78877A",
    selection: "#E7EBDD",
    pressed: "#EEF0E5",
    accent: "#193C33",
    onAccent: "#FFFDF6",
    accentSoft: "#DDE6D8",
    gold: "#A26F1F",
    goldBright: "#E3B35C",
    goldSoft: "#F6E7C6",
    onGold: "#2A1E0A",
    success: "#2F6B4A",
    successSoft: "#DCEBDF",
    featured: "#193C33",
    featuredRaised: "#22493F",
    onFeatured: "#FFFDF6",
    featuredMuted: "#C9D7C8",
    featuredAccent: "#F1CC88",
    featuredAction: "#FFFDF6",
    featuredActionText: "#193C33",
    featuredOutline: "rgba(255,253,246,0.28)",
    textSelection: "#ADC2AF",
    error: "#893B2C",
    errorSoft: "#F4E1DB",
    chartTrack: "#E0DDCF",
    scrim: "rgba(16,28,23,0.42)",
    shadow: "rgba(25,60,51,0.14)",
    toast: "#1E2F29",
    onToast: "#F8F2E7",
    toastAction: "#F0CF8E",
  },
  dark: {
    canvas: "#121513",
    sunken: "#0D0F0E",
    surface: "#1B201C",
    raised: "#232A25",
    text: "#F3EEE3",
    muted: "#B9C3B7",
    subtle: "#8D998F",
    divider: "#2C352F",
    outline: "#45514A",
    strongOutline: "#758477",
    selection: "#2B3931",
    pressed: "#242C27",
    accent: "#E8C992",
    onAccent: "#241D13",
    accentSoft: "#3A3424",
    gold: "#E8C992",
    goldBright: "#F0CF8E",
    goldSoft: "#3A3122",
    onGold: "#241D13",
    success: "#8FC9A2",
    successSoft: "#22372A",
    featured: "#1F3A2F",
    featuredRaised: "#29473A",
    onFeatured: "#F8F2E7",
    featuredMuted: "#C2D1C1",
    featuredAccent: "#E8C992",
    featuredAction: "#E8C992",
    featuredActionText: "#241D13",
    featuredOutline: "rgba(248,242,231,0.22)",
    textSelection: "#566D5A",
    error: "#FFB4A5",
    errorSoft: "#3B2420",
    chartTrack: "#2A332D",
    scrim: "rgba(0,0,0,0.58)",
    shadow: "rgba(0,0,0,0.5)",
    toast: "#F3EEE3",
    onToast: "#1B201C",
    toastAction: "#7A4F10",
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

  const value = useMemo(() => {
    /** @param {AppearancePreference} next */
    function selectAppearance(next) {
      if (preference === next) return;
      try {
        storage.setItemSync(preferenceKey, next);
      } catch {
        // The choice still applies for this session.
      }
      setPreference(next);
    }
    return { colors, scheme, preference, selectAppearance };
  }, [colors, scheme, preference]);

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useAppTheme() {
  return useContext(ThemeContext);
}
