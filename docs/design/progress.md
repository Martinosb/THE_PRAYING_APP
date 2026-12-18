# Implementation progress

Tracks the [UI maturity plan](ui-maturity-plan.md). Finding IDs (M1, F3…) refer to that plan.

## Architecture (where things live)

| Area | Files |
|---|---|
| Tokens: spacing, radius, type ramp, springs, elevation | `src/design/tokens.ts` |
| Fonts (Newsreader + Inter, Material Symbols on Android/web) | `src/design/fonts.ts` |
| Palettes (light/dark colour roles) | `src/theme.tsx` |
| Components | `src/components/` (Text, Icon, PressableScale, Button, IconButton, Chip, SegmentedControl, Card, Field, Screen, HeaderButton, GlassSurface, Toast, Menu, Skeleton, EmptyState, ProgressRing, ArchMark, RequestRow, TodayCard, Habit, Heatmap, TimeField) |
| Motion helpers | `src/motion/haptics.ts`, `src/motion/layout.ts` (web-safe layout transitions) |
| Shared request actions with haptics, toasts and undo | `src/actions.ts` |
| App preferences (onboarding, goal, reminders, hints, milestones) | `src/prefs.tsx` |
| Habit engine (streaks with grace days, weeks, milestones, verses) | `src/habits/` |
| Reminders (14-day personalised schedule, evening nudge, tap routing) | `src/reminders.ts` |
| Delete operations and ordered sync | `src/book.ts` (`deleteRequest`, `unrecordPrayer`, delete ops in `synchronize`) |

## Status

| Phase | State |
|---|---|
| 0 Foundations (tokens, fonts, icons, component kit, palette) | Done |
| 1 Motion (Amen moment, press springs, sheets, toasts, collapsing titles, native tabs on Android, splash hold) | Done; native-only checks pending on device |
| 2 Flow (onboarding, Today, Requests, Detail, forms, delete, undo, copy) | Done |
| 3 Pray focus mode | Done |
| 4 Habit and reward (streak, grace, goal, milestones, testimonies, smart reminders, celebration, weekly reflection, image share cards, store review prompt) | Done |
| 5 Polish (heatmap, empty states, dark mode, splash, keep-awake in Pray mode, sync indicator, Maestro flows, tests) | Done; see device checks below |

## Decisions

- Swipe right means "prayed" everywhere (cards and rows); swipe left skips on the Today card and reveals Pin/Archive on rows.
- Testimony notes are local-only (`book.testimonies`), preserved through sync merges and guest import, because the portal tables have no column for them.
- Deletes are queued as operations and sent after creates/updates, children first.
- Keyframe entering animations and layout transitions are disabled on web (`src/motion/layout.ts`) because Reanimated's web implementation takes elements out of flow inside scroll views.
- Shared values are written with `.set()` to satisfy the React Compiler lint rules.
- Category colours from earlier versions are mapped to the new palette when displayed; stored values are untouched.
- Share cards are drawn off-screen and captured with `react-native-view-shot`; web and failures fall back to text sharing.
- The store review prompt appears only after closing a celebration (second answered prayer, or 14/30-day streak), at most once per app version.
- An answered prayer that reaches an "answered" milestone shows both in one celebration.

## Verify before release (needs a device)

- Haptics feel and timing on iOS and Android.
- Native tabs on Android (Material icons, labels, indicator colour).
- Liquid Glass header buttons on iOS 26; opaque fallback on older iOS.
- Swipe gestures on the Today card and rows alongside vertical scrolling.
- Form sheets: iOS detents; Android drag-to-dismiss.
- Reminder scheduling, the evening nudge, and tapping a reminder opening Today or Pray.
- Splash hand-off with the fonts loaded.
- Image share cards (capture of the hidden card, then the share sheet).
- The store review sheet (TestFlight and internal testing tracks show it differently).
- Run the Maestro flows in `.maestro/`.
