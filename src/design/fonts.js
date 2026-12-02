import { Platform } from "react-native";
import { useFonts } from "expo-font";
import { Newsreader_400Regular } from "@expo-google-fonts/newsreader/400Regular";
import { Newsreader_400Regular_Italic } from "@expo-google-fonts/newsreader/400Regular_Italic";
import { Newsreader_500Medium } from "@expo-google-fonts/newsreader/500Medium";
import { Newsreader_600SemiBold } from "@expo-google-fonts/newsreader/600SemiBold";
import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_500Medium } from "@expo-google-fonts/inter/500Medium";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { Inter_700Bold } from "@expo-google-fonts/inter/700Bold";
import { MaterialSymbols_400Regular } from "@expo-google-fonts/material-symbols/400Regular";
import { MaterialSymbols_400Regular_Filled } from "@expo-google-fonts/material-symbols/400Regular_Filled";

const textFonts = {
  Newsreader_400Regular,
  Newsreader_400Regular_Italic,
  Newsreader_500Medium,
  Newsreader_600SemiBold,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
};

// iOS draws SF Symbols natively; Android and web draw Material Symbols from
// these fonts. Loading them up front means icons never pop in.
const iconFonts =
  Platform.OS === "ios"
    ? {}
    : { MaterialSymbols_400Regular, MaterialSymbols_400Regular_Filled };

export const filledSymbolFont = {
  name: "MaterialSymbols_400Regular_Filled",
  font: MaterialSymbols_400Regular_Filled,
};

/** @returns {boolean} true once fonts are ready or have failed to load. */
export function useAppFonts() {
  const [loaded, error] = useFonts({ ...textFonts, ...iconFonts });
  return loaded || !!error;
}
