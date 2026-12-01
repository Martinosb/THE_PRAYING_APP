import { Platform } from "react-native";
import { LinearTransition } from "react-native-reanimated";

const native = Platform.OS !== "web";

// Reanimated's web layout transitions take elements out of normal flow while
// they run, which breaks scrolling lists. Native platforms keep the motion;
// the web build simply re-flows.
export const listLayout = native
  ? LinearTransition.springify().duration(380).dampingRatio(0.9)
  : undefined;
export const sectionLayout = native
  ? LinearTransition.springify().duration(420).dampingRatio(0.9)
  : undefined;

/** Use an entering/exiting animation only where it is reliable. */
export function nativeOnly(animation) {
  return native ? animation : undefined;
}
