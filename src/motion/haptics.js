import { Platform } from "react-native";
import * as Haptics from "expo-haptics";

let enabled = true;

export function setHapticsEnabled(value) {
  enabled = value !== false;
}

function run(effect) {
  if (!enabled || Platform.OS === "web") return;
  effect().catch(() => {});
}

// A small vocabulary so every screen feels the same in the hand.
export const haptic = {
  /** Chips, segments, toggles, pickers. */
  select: () => run(() => Haptics.selectionAsync()),
  /** A light touch: opening menus, pinning, skipping. */
  tap: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** A firmer touch: the start of a long-press, a swipe passing its threshold. */
  firm: () =>
    run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  /** Soft, used as rhythm in breathing and timers. */
  soft: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft)),
  /** A completed action. */
  success: () =>
    run(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
    ),
  /** Something could not be done. */
  error: () =>
    run(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error),
    ),
  /** A heavier, celebratory beat: answered prayers and milestones. */
  celebrate: () =>
    run(async () => {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      await new Promise((resolve) => setTimeout(resolve, 120));
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }),
};
