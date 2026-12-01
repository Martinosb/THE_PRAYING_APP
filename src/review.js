import { Platform } from "react-native";
import * as StoreReview from "expo-store-review";
import Constants from "expo-constants";

/**
 * Ask for a store rating at a moment of delight, at most once per app
 * version, and only where the platform can show its own review sheet.
 */
export async function maybeAskForReview(prefs, update) {
  if (Platform.OS === "web") return;
  const version = Constants.expoConfig?.version ?? "1";
  if (prefs.reviewPromptedAt === version) return;
  try {
    if (!(await StoreReview.hasAction())) return;
    update({ reviewPromptedAt: version });
    await StoreReview.requestReview();
  } catch {
    // The store may decline to show the prompt; that's fine.
  }
}
