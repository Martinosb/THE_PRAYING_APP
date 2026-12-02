import React from "react";
import { Platform, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { filledSymbolFont } from "../design/fonts";
import { useAppTheme } from "../theme";

// One vocabulary of icons. `ios` names SF Symbols; `md` names Material
// Symbols used on Android and web. `iosFilled` is used when `filled` is set.
const glyphs = {
  add: { ios: "plus", md: "add" },
  answered: { ios: "sparkles", md: "auto_awesome" },
  archive: { ios: "archivebox", md: "archive" },
  back: {
    ios: "chevron.left",
    md: Platform.OS === "android" ? "arrow_back" : "chevron_left",
  },
  bell: { ios: "bell", iosFilled: "bell.fill", md: "notifications" },
  book: { ios: "book.closed", iosFilled: "book.closed.fill", md: "menu_book" },
  breathe: { ios: "wind", md: "air" },
  calendar: { ios: "calendar", md: "calendar_today" },
  chart: { ios: "chart.bar", iosFilled: "chart.bar.fill", md: "bar_chart" },
  check: { ios: "checkmark", md: "check" },
  checkCircle: {
    ios: "checkmark.circle",
    iosFilled: "checkmark.circle.fill",
    md: "check_circle",
  },
  chevronDown: { ios: "chevron.down", md: "expand_more" },
  chevronRight: { ios: "chevron.right", md: "chevron_right" },
  circle: { ios: "circle", md: "radio_button_unchecked" },
  close: { ios: "xmark", md: "close" },
  cloudDone: { ios: "checkmark.icloud", md: "cloud_done" },
  cloudOff: { ios: "icloud.slash", md: "cloud_off" },
  contrast: { ios: "circle.lefthalf.filled", md: "contrast" },
  dark: { ios: "moon", iosFilled: "moon.fill", md: "dark_mode" },
  delete: { ios: "trash", md: "delete" },
  edit: { ios: "pencil", md: "edit" },
  flame: { ios: "flame", iosFilled: "flame.fill", md: "local_fire_department" },
  goal: { ios: "target", md: "track_changes" },
  heart: { ios: "heart", iosFilled: "heart.fill", md: "favorite" },
  history: { ios: "clock.arrow.circlepath", md: "history" },
  light: { ios: "sun.max", iosFilled: "sun.max.fill", md: "light_mode" },
  lock: { ios: "lock", iosFilled: "lock.fill", md: "lock" },
  mail: { ios: "envelope", md: "mail" },
  mic: { ios: "mic", iosFilled: "mic.fill", md: "mic" },
  more: { ios: "ellipsis", md: "more_horiz" },
  note: { ios: "square.and.pencil", md: "edit_note" },
  pause: { ios: "pause.fill", md: "pause" },
  person: {
    ios: "person.crop.circle",
    iosFilled: "person.crop.circle.fill",
    md: "account_circle",
  },
  pin: { ios: "pin", iosFilled: "pin.fill", md: "keep" },
  play: { ios: "play.fill", md: "play_arrow" },
  pray: {
    ios: "hands.sparkles",
    iosFilled: "hands.sparkles.fill",
    md: "volunteer_activism",
  },
  quote: { ios: "quote.opening", md: "format_quote" },
  restore: { ios: "arrow.uturn.backward.circle", md: "unarchive" },
  search: { ios: "magnifyingglass", md: "search" },
  settings: { ios: "gearshape", iosFilled: "gearshape.fill", md: "settings" },
  share: { ios: "square.and.arrow.up", md: "share" },
  skip: { ios: "forward.end", iosFilled: "forward.end.fill", md: "skip_next" },
  sort: { ios: "arrow.up.arrow.down", md: "swap_vert" },
  sound: {
    ios: "speaker.wave.2",
    iosFilled: "speaker.wave.2.fill",
    md: "volume_up",
  },
  sparkle: { ios: "sparkle", md: "auto_awesome" },
  sun: { ios: "sun.horizon", iosFilled: "sun.horizon.fill", md: "wb_twilight" },
  stop: { ios: "stop.fill", md: "stop" },
  sync: { ios: "arrow.triangle.2.circlepath", md: "sync" },
  timer: { ios: "timer", md: "timer" },
  trophy: { ios: "rosette", md: "workspace_premium" },
  undo: { ios: "arrow.uturn.backward", md: "undo" },
};

/** @typedef {keyof typeof glyphs} IconName */

/**
 * @param {object} props
 * @param {IconName} props.name
 * @param {number} [props.size]
 * @param {string} [props.color] Palette role or colour.
 * @param {boolean} [props.filled]
 * @param {"regular" | "medium" | "semibold" | "bold"} [props.weight]
 * @param {any} [props.style]
 */
export function Icon({
  name,
  size = 22,
  color = "text",
  filled = false,
  weight = "medium",
  style = undefined,
}) {
  const { colors } = useAppTheme();
  const glyph = glyphs[name];
  const tint = colors[color] ?? color;
  if (!glyph) return <View style={{ width: size, height: size }} />;
  return (
    <SymbolView
      name={{
        ios: /** @type {any} */ ((filled && glyph.iosFilled) || glyph.ios),
        android: /** @type {any} */ (glyph.md),
        web: /** @type {any} */ (glyph.md),
      }}
      size={size}
      tintColor={tint}
      weight={
        /** @type {any} */ ({
          ios: weight,
          android: filled ? filledSymbolFont : undefined,
        })
      }
      resizeMode="scaleAspectFit"
      style={[{ width: size, height: size }, style]}
      accessible={false}
      importantForAccessibility="no"
    />
  );
}
