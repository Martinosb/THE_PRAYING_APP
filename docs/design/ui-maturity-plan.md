# UI & Experience Maturity Plan

*Design audit of The Praying App (Expo SDK 58) — December 2026*

This document reviews the current interface and flow screen by screen, names what makes it feel basic, and lays out a phased plan to make it feel mature, fluid, and rewarding to come back to every day.

The audit was done by reading every screen in `src/` and running the web build at phone size (390×844) in light and dark mode with a realistic sample prayer book (3 categories, 6 requests, ~17 logs, 1 scripture).

---

## 1. Verdict

The app has a **good soul and a prototype body.**

The palette (forest green, parchment, honey gold), the serif headlines, and the "one prayer at a time" queue on Today are a real identity — calm, devotional, not another generic to-do app. The data model is solid and offline-first. Accessibility basics are better than most student or indie apps: 48 pt touch targets, roles and labels, and Reduce Motion and Reduce Transparency are respected.

What makes it feel basic is everything *between* the screens:

- **Almost nothing moves.** The only animation in the app is the confetti. Cards, lists, filters, menus and tab switches all snap.
- **There are no icons.** Every icon is a text glyph: `‹ Back`, `⋯`, `+`, `›`, `▾`, `×`.
- **The core moment is a checkbox.** Praying, the whole point of the app, is a single button tap. The card it lives on is instantly replaced by the next request, so the celebration plays over a *different* prayer.
- **There is no progression loop.** There are no streaks, milestones or reflection on answered prayers, and nothing pulls you back tomorrow except a generic notification.
- **Every control is the same outlined 48 pt pill.** Hierarchy comes only from fill and no fill, so screens feel dense and flat.

---

## 2. Keep these (don't redesign them away)

| Strength | Where |
|---|---|
| Warm, coherent light **and** dark palettes | `src/theme.tsx` |
| Serif display type gives a devotional, "book" feeling | `src/ui.js` |
| Featured "today" card with one clear primary action | `src/app/(book)/(today)/index.tsx` |
| Smart queue: pinned first, then least-recently prayed | `src/prayer-queue.ts` |
| 7-day rhythm strip | Today screen |
| iOS native tabs, form sheets and Liquid Glass with an opaque fallback | `book-navigation.ios.js`, `_layout.js` |
| Confetti respects Reduce Motion and is a custom, on-brand design | `src/prayer-confetti.tsx` |
| Accessible roles, labels and live regions throughout | all screens |

---

## 3. Audit findings

Severity: **High** = hurts the core loop or feels broken. **Medium** = feels unfinished. **Low** = polish.

### 3.1 Motion & feedback

| # | Finding | Sev | Location |
|---|---|---|---|
| M1 | After **Mark as prayed**, the featured card is replaced by the next request in the same frame. The confetti then plays over the *new* request, so you never see "this prayer — done". | High | `(today)/index.js:51-63`, `frame.js:103` |
| M2 | No haptic on **Mark as prayed**, the most important tap in the app. Haptics exist only in the New Request form. | High | `(today)/index.js:51`, `prayer-detail.js:58`, `new.js:99` |
| M3 | No press feedback beyond an opacity change to 0.84. There is no scale, spring or ripple. | Med | `ui.js:90-105` |
| M4 | Lists, filter results, the status panel and the "Up next" items appear and disappear without layout animation. Changing a category chip makes the whole list jump. | Med | `requests.js:105-185` |
| M5 | The request actions menu has **no animation on Android** (`animationType="none"`) and only a fade on iOS. It doesn't grow from the `⋯` button. | Med | `prayer-detail.js:312` |
| M6 | Android and web tab switches use `router.replace`, so screens remount with no transition and scroll position is lost. | Med | `frame.js:71-73` |
| M7 | Errors appear only as red inline text. There is no toast or snackbar, and **no undo** for prayed, skipped, archived or answered. | Med | `frame.js:132-139` |
| M8 | Numbers (prayed today, days prayed, progress metrics) change without counting or transition. | Low | Today, Progress |

### 3.2 Visual system

| # | Finding | Sev | Location |
|---|---|---|---|
| V1 | No icon set. Text glyphs (`‹`, `⋯`, `+`, `›`, `▾`, `×`, `✓`) render differently per platform and font and look improvised. | High | `back-control.js:12`, `prayer-detail.js:139`, `requests.js:101,157`, `sheet-close.ios.js:40`, `(today)/index.js:116` |
| V2 | Fonts are system fallbacks: Georgia on iOS and web, generic `serif` (Noto Serif) on Android. The brand looks different on each platform. `expo-font` is installed but unused. | High | `ui.js:12-16` |
| V3 | There is no type scale. Sizes 42, 38, 33, 26, 25, 22, 19, 17, 16, 14 and 13 are hard-coded across files. Request rows use the 26 pt serif *section heading* style, so lists look heavy and wrap early. | Med | `requests.js:156`, `prayer-detail.js:361,387` |
| V4 | There are no spacing, radius or elevation tokens. Radii of 10, 12, 16, 20 and 24 are mixed, and everything is flat, so cards don't separate from the page. | Med | throughout |
| V5 | Only two button styles (filled and outlined) at one size. Chips, filters, secondary actions, links and toggles all look the same. On Requests the header is a 2-button row plus a row of 48 pt chips, so the first list item starts around 330 pt down. | Med | `ui.js:67-117`, `requests.js:36-74` |
| V6 | Category colours are saturated Tailwind defaults (`#ef4444`, `#3b82f6`…) that clash with the muted, earthy palette, especially on parchment. | Low | `categories.js:1-11` |
| V7 | Dates repeat the year everywhere ("Last prayed Nov 30, 2026") instead of relative, human dates ("Yesterday", "3 days ago"). | Low | `prayer-stats.js:13-19` |

### 3.3 Flow & usability

| # | Finding | Sev | Location |
|---|---|---|---|
| F1 | **No onboarding.** First launch shows an empty card saying "What's on your heart?" There is no prompt to set a reminder or choose categories, and no explanation of how the queue works. | High | `(today)/index.js:193-197` |
| F2 | **No real "praying" experience.** You can't see the request full-screen, with its scripture, quietly, then move to the next one. "Open prayer", "Mark as prayed" and "Skip" compete as three equal actions. | High | `(today)/index.js:176-187` |
| F3 | **Answered prayer is buried** in the `⋯` menu, gets no celebration, and doesn't ask *how* it was answered. Testimony is the most emotionally rewarding moment in a prayer app, and it is currently the least designed. | High | `prayer-detail.js:113` |
| F4 | **No delete** for requests, categories, scriptures or log entries, and no confirmation or undo for Archive. | High | `prayer-detail.js:102-117` |
| F5 | The daily reminder is a free-text "24-hour" field, even though `@react-native-community/datetimepicker` is already a dependency. | Med | `settings.js:95-100` |
| F6 | Notifications are generic ("Time for prayer"). Tapping one doesn't open Today, and they never mention today's prayers or your rhythm. | Med | `reminders.js:21-32` |
| F7 | Status filter is hidden behind a toggle that pushes the list down. There's no search and no swipe actions, and only newest-first sorting. | Med | `requests.js:89-121` |
| F8 | Category creation is inconsistent: a full-screen page from Categories, but inline in the New Request sheet, which also silently prepends a "Personal" chip even when you have your own categories. | Med | `app/category.js`, `new.js:47-52`, `_layout.js:46` |
| F9 | Empty Today shows **two** "add" CTAs (card button and FAB). In the populated state the FAB floats over "Up next" content. | Low | `(today)/index.js:96-120` |
| F10 | Blank flash on launch: the provider renders `null` while auth resolves, then "Opening your prayer book…" text. There's no held splash or skeleton. | Low | `context.js:17`, `(today)/index.js:143` |
| F11 | Prayer history on the detail screen is unbounded and undifferentiated: every quick tap and every detailed session look the same. | Low | `prayer-detail.js:220-249` |
| F12 | Inconsistent copy: "Mark as prayed" vs "Mark prayed today", "Open prayer", and "Log session" (jargon). | Low | Today, detail |
| F13 | Progress chart has no today marker, no weekly grouping and no comparison to the previous period, so it's informative but not motivating. | Low | `progress.js:64-105` |

---

## 4. Design direction

**"Quiet, warm, alive."** The app should feel like a well-made prayer journal that responds gently to you. It should not be a game and should not shout.

Principles that guide every change below:

1. **One thing at a time.** Each screen has one obvious primary action. Everything else is quieter.
2. **Every action answers back.** Every tap gets visual and haptic acknowledgement within 100 ms. Every destructive or state-changing action offers undo.
3. **Motion explains, never decorates.** Elements move *from* where they came and *to* where they go. Springs, not linear tweens. Everything collapses to fades under Reduce Motion.
4. **Reward faithfulness, never shame.** Habit mechanics (streaks, goals) must be gentle: grace days, no red "you broke it" states, and no manipulative notifications. Rewards should point to *God's faithfulness* (answered prayers) as much as to *your consistency*.
5. **Native first.** Use platform tabs, sheets, pickers and symbols, and add brand on top.

---

## 5. The plan

### Phase 0 — Foundations (design system)  ·  ~1 week

Without this, every later change re-invents values.

**0.1 Tokens** — new `src/design/tokens.ts`
- **Spacing:** 4, 8, 12, 16, 20, 24, 32, 40, 56.
- **Radius:** `sm 8`, `md 12`, `lg 20`, `xl 28`, `pill 999`, with `borderCurve: "continuous"` everywhere.
- **Elevation:** 3 levels using `boxShadow` (RN 0.88 supports it), tinted by palette rather than black. Dark mode uses a lighter surface instead of a shadow.
- **Type scale:** one ramp, used through a `<Text variant="…">` component.

  | Variant | Font | Size/Line | Use |
  |---|---|---|---|
  | `display` | Serif 600 | 40/46 | Screen titles |
  | `title` | Serif 500 | 30/36 | Featured card, detail title |
  | `headline` | Serif 500 | 22/28 | Section headers |
  | `body` | Sans 400 | 16/24 | Copy |
  | `bodyStrong` | Sans 600 | 16/24 | List titles, buttons |
  | `caption` | Sans 400 | 13/18 | Metadata |
  | `overline` | Sans 700, +1.2 tracking | 12/16 | Kickers |

- **Motion tokens:** `durations { instant 100, quick 180, base 260, slow 420 }` and `springs { snappy {damping 18, stiffness 260}, gentle {damping 20, stiffness 140}, bouncy {damping 12, stiffness 180} }`.

**0.2 Fonts** — bundle with the `expo-font` config plugin (already listed in `app.json` plugins) via `@expo-google-fonts/*`:
- Serif: **Newsreader** or **Fraunces** (warm, literary, with good italics for scripture).
- Sans: **Inter** or **Source Sans 3**.
- Same rendering on iOS, Android and web. Fixes V2.

**0.3 Icons** — `expo-symbols` (SDK 58: `~58.0.5`) for SF Symbols on iOS. Use Material Symbols on Android, through native tabs' `md=` prop and `@expo/vector-icons` `MaterialCommunityIcons` elsewhere. Wrap both in one `<Icon name="…">` component with a small semantic map: `back`, `more`, `add`, `check`, `pin`, `skip`, `sparkle`, `book`, `flame`, `bell`, `trash`, `search`. Fixes V1.

**0.4 Component kit** — rebuild `src/ui.js` into `src/components/`:
- `Button` with variants `primary | secondary | tertiary (text) | destructive` and sizes `lg | md | sm`, plus loading and disabled states.
- `IconButton` (round, 44–48 pt), `Chip` (32–36 pt, selectable, optional colour dot) and `SegmentedControl`.
- `Card` (surface + elevation), `ListRow` (leading dot or icon, title, meta, trailing chevron, swipe actions), `SectionHeader` (title + trailing text action).
- `Sheet` (one implementation for every modal form), `Toast` (with action slot for **Undo**), `Skeleton`, `EmptyState` (icon or illustration, title, body, CTA).
- `PressableScale`: a shared pressable that scales to 0.97 with a spring and fires an optional haptic. Every tappable thing uses it. Fixes M3.

**0.5 Category palette** — replace the Tailwind colours with 9 harmonised, slightly desaturated hues tuned for both canvases, e.g. Clay `#B5654A`, Ochre `#C08A3E`, Olive `#7D8B4A`, Sage `#5E8C6A`, Teal `#3F7F86`, Slate `#557096`, Plum `#7E5A86`, Rose `#B0607A`, Stone `#7A766C`. Map old values to the nearest new hue so existing data doesn't need migrating. Fixes V6.

---

### Phase 1 — Motion & transitions  ·  ~1–1.5 weeks

Add `react-native-reanimated` (SDK 58 bundles `4.7.1` with `react-native-worklets 0.13.0`) and `react-native-gesture-handler` (`~3.3.0`) with `npx expo install`. Both are already present transitively but not declared. Requires a new development build.

**1.1 The "Amen" moment** — redesign of M1 and M2, the single most important interaction.

1. **Press-in (0 ms):** the button compresses to 0.96 and a light haptic fires (`ImpactFeedbackStyle.Light`).
2. **Hold for intention (optional, 600 ms):** a press-and-hold variant fills a gold ring around the button. Releasing early behaves as a normal tap. This makes the action feel deliberate rather than like ticking a box.
3. **Confirm (≈0–400 ms):** the button morphs into a check pill ("Prayed"). A success haptic fires. The current confetti and medallion play *centred on the card*, not the screen.
4. **Settle (400–900 ms):** the card holds for about 700 ms showing "Prayed · Peace at home" with a subtle gold glow. The "prayed today" counter in the header ticks up with a number roll.
5. **Advance (900–1300 ms):** the card slides and fades left (`translateX -24`, `opacity 0`, `scale 0.98`). The next request rises from "Up next" into the featured slot, using a Reanimated **shared element / layout transition** so it visibly travels upward. The remaining "Up next" rows close the gap with `LinearTransition.springify()`.
6. **Day cell:** the rhythm strip's "today" circle fills with a radial wipe, and its number crossfades to ✓.
7. **Toast:** "Marked as prayed · **Undo**" for 4 s.

Under Reduce Motion: haptics, crossfades and the toast stay; the confetti, slide and glow are skipped.

**1.2 Global transitions**
- **Tabs:** move Android from the custom `Slot` and `router.replace` bar to `expo-router/native-tabs`, which supports Android in SDK 58 and takes `md` icons. Tabs then keep state and scroll, get the Material motion, and match iOS. Keep the custom bar only on web, but with a sliding selection pill and cross-fade. Fixes M6.
- **Stack pushes:** use the native push on iOS and `slide_from_right` / `fade_from_bottom` per context on Android. Today → prayer detail should feel like *opening* the card: shared-element transition of the title and category kicker.
- **Sheets:** standardise all forms (New request, Log session, Scripture, **New/Edit category**) on one sheet presentation. On Android, replace the instant transparent modal with a spring-driven bottom sheet (gesture to dismiss, backdrop fades 0→0.4). Fixes F8.
- **Large title:** collapse the 40 pt serif title into a compact header on scroll (Reanimated scroll handler), with a hairline divider that appears only once scrolled.

**1.3 Micro-interactions catalogue**

| Element | Trigger | Motion | Haptic |
|---|---|---|---|
| Any pressable | press in/out | scale 1→0.97→1, `snappy` | — |
| Chip / segment | select | fill crossfade + selection pill slides (layout) | `selectionAsync` |
| Requests list | filter/category change | items `FadeIn.duration(180)` / `FadeOut`, rest `LinearTransition` | — |
| Status filter | open | replace toggle with a `SegmentedControl`; indicator slides | selection |
| `⋯` menu | open | scale 0.9→1 + fade from the top-right origin, 180 ms | light |
| Toast | show/hide | slide up 16 pt + fade; swipe to dismiss | — |
| Pin | toggle | pin icon rotates 45° and drops in; row moves to top of queue | light |
| Skip | tap | card slides right and fades; "Skipped · Undo" toast | light |
| Rhythm dots | screen focus | stagger in, 30 ms apart | — |
| Progress bars | range change | bars grow from 0 with stagger; metrics count up | selection |
| Save in forms | success | button → check, sheet dismisses after 250 ms | success |
| Validation error | submit | field shakes (±6 pt, 3 cycles) + error text fades in | error |
| Mark answered | confirm | see 3.3 | success, heavy |

**1.4 Launch** — `expo-splash-screen` (`~58.0.14`): `preventAutoHideAsync()` until fonts **and** the book are loaded, then fade out, so the blank frame is gone. Use `Skeleton` cards instead of "Opening…" text. Fixes F10.

---

### Phase 2 — Flow & usability  ·  ~2 weeks

**2.1 Onboarding (first launch, 4 short screens, skippable)**
1. **Welcome** — "A quiet place to carry your prayers." Brand illustration and a Continue button.
2. **What's on your heart?** — pick 2–5 category presets as chips (the existing `categoryPresets`).
3. **Add your first request** — one field with a pre-selected category.
4. **When do you pray?** — Morning / Midday / Evening presets plus a native time picker. Ask for notification permission *here*, with context, not cold from Settings.

You land on Today with the first card ready and a one-time coach mark on "Pray". Fixes F1.

**2.2 Today, redesigned**
- **Header:** date overline, "Good morning, {name}" (optional name from onboarding), and a compact **streak chip** (flame/candle icon + "6 days").
- **Featured card:** category chip, title, the last scripture attached to this request (if any) in italic serif, and the reason ("Not prayed in 4 days").
  - **Primary:** "Pray" (opens Focus mode, see Phase 3). Secondary on the same row: **✓ Prayed** (quick-mark). "Skip" becomes a swipe-right gesture on the card plus an overflow item.
  - Swipe left = prayed, swipe right = skip (Tinder-style physics, with a coloured hint revealed under the card).
- **Today's progress ring:** "2 of 5 prayed" as a small ring next to the header. When it completes, a "You've prayed through today's list" end-state with a scripture and the option to "Pray for one more".
- **Up next:** a compact list with category dots, reordered by drag (pin = long-press).
- **Rhythm:** keep the 7-day strip, but show the streak and the weekly goal ("5 of 7 days this week").
- **Verse of the day** card at the bottom (local, curated list, no network).
- The FAB is hidden when the empty-state CTA is visible. Fixes F9.

**2.3 Requests**
- Collapse the header: title row with search and add icon buttons. Category chips at 32 pt height. The **status `SegmentedControl` (Active · Answered · Archived)** is sticky under the header. Remove "Manage categories" from the primary row (move it to a chip-row "Edit" button or to Settings).
- Rows: `bodyStrong` sans title (not 26 pt serif), one-line details, and relative meta ("Prayed yesterday · 6 times"). Add a small "prayed today" check badge.
- **Swipe actions:** left = Mark prayed; right = Pin / Answered / Archive. Full swipe performs the first action, with Undo.
- **Search** (title + details + scripture text), with results that animate in.
- **Sort:** Newest · Least recently prayed · Most prayed.
- Fixes V3, V5 and F7.

**2.4 Prayer detail**
- A hero area with category colour wash, title, details and a status pill.
- A sticky bottom action bar: **Pray** (Focus mode) and **✓ Prayed today**, which becomes "Prayed today · Undo" once done.
- An "Answered" CTA visible as a secondary action, not hidden in `⋯`.
- A **Prayer history timeline**: vertical line with dots, grouped by month. Quick taps show as small dots; timed sessions with notes show as cards. Collapse after 5 entries with "Show all". Fixes F11.
- Scriptures: swipeable cards (horizontal pager) with share and copy.
- `⋯` menu adds **Delete** (with confirmation) and keeps Edit / Pin / Archive. Fixes F4.

**2.5 Forms**
- **Reminder:** a native time picker (already a dependency), multiple reminders (morning and evening), and a weekday selector. Fixes F5.
- **Log session:** a "Duration" stepper (5 / 10 / 15 / 30 chips plus custom) instead of a number field; date and time pickers on every platform (web falls back to `<input type="date">`). Rename to **"Add a prayer note"**.
- **New request:** drop the auto-injected "Personal" when the user has categories. Category chips show their colour. Add an optional "Remind me about this" toggle (pin).
- **Category:** move to a sheet. Live preview of the chip with the selected colour. Presets with emoji/icon.

**2.6 Feedback layer**
- A global `ToastProvider` at the root. Every state change (prayed, skipped, pinned, answered, archived, deleted, saved, synced) gets a toast, with **Undo** wherever reversible. Fixes M7.
- A sync status dot in the header (green synced / gold pending / grey offline) instead of only text in Settings.

**2.7 Copy pass** — one verb set used everywhere: **Pray**, **Prayed**, **Skip today**, **Answered**, **Archive**, **Add note**. Relative dates via `Intl.RelativeTimeFormat`, falling back to "Nov 30" without the year when it's the current year. Fixes F12 and V7.

---

### Phase 3 — The core loop: "Pray" focus mode  ·  ~1.5 weeks

This is the feature that turns the app from a *list you tick* into a *place you pray*. It's what makes people come back.

**Entry points:** "Pray" on Today (prays through the queue) and "Pray" on a request (just that one).

**Experience:**
1. Full-screen, distraction-free, using the dark `featured` palette regardless of theme. The status bar is hidden.
2. **Optional 3-breath intro:** a softly pulsing circle ("Be still…") with gentle haptic ticks on each inhale. It can be skipped and remembers your preference.
3. **One request per page** in a horizontal pager. Each page shows the title (large serif), details, attached scripture, and an "Add a note" affordance.
4. An **optional quiet timer** ring at the top (off / 2 / 5 / 10 minutes) with a soft chime at the end (`expo-audio`, off by default).
5. **Swipe or tap "Amen"** to log the prayer and advance. The Amen choreography from 1.1 runs in miniature. Duration is recorded automatically into `duration_minutes`, so Progress finally gets real minutes data.
6. **Session summary:** "You prayed for 4 requests · 12 minutes", the updated streak with an animated flame or candle, the scripture of the day, and **Done**. If a milestone was reached, show the milestone card (Phase 4).

Data needs no schema change. It reuses `logSession` with `prayed_at`, `duration_minutes` and `note`.

---

### Phase 4 — Habit & reward (healthy "addictive")  ·  ~1.5 weeks

Mechanics that create a *pull* to return, designed so they never become guilt.

| Mechanic | Design | Guardrails |
|---|---|---|
| **Streak** | Consecutive days with ≥1 prayer. Candle/flame icon on Today; it grows subtly at 7, 30 and 100 days. | **1 grace day per week** (shown as a hollow dot, not a break). No red or "lost" states; a reset says "Welcome back". |
| **Weekly goal** | User picks 3 / 5 / 7 days per week in onboarding. A ring on Today fills over the week. | Goal can be changed any time; no penalty. |
| **Daily completion** | "2 of 5" ring → "You've prayed through today's list" end-state. | Queue size is the user's own active list. |
| **Milestones** | First prayer, first answered, 7-day streak, 50 prayers, 10 answered, 100 days… Each unlocks a quiet full-screen card with a scripture and an optional share. | Max one per session; never interrupts mid-prayer. |
| **Answered prayers — "Testimonies"** | Marking *Answered* opens a sheet: "How was it answered?" (optional note and date). Then a gold, heavier celebration than the prayed one, with a heavy and success haptic. A new **Testimonies** view (on the Progress screen, or a tab) shows answered prayers as a timeline: "Prayed 23 times over 41 days → Answered Nov 20". | This is the emotional heart of the app; give it the best design in the product. |
| **Reflection** | A Sunday-evening "Your week in prayer" card: days prayed, requests covered, longest session, one answered prayer. | Local only; one card a week. |
| **Smarter reminders** | Content-aware body: "3 prayers waiting · Peace at home hasn't been prayed in 4 days" (with a privacy toggle to hide titles on the lock screen). Optional gentle evening nudge *only* if the user hasn't prayed and has a streak running. Tap deep-links to Today or Focus mode via `useLastNotificationResponse` from `expo-notifications`. | Max 2 a day, user-controlled, never guilt copy. Fixes F6. |
| **Shareable cards** | Answered prayer or scripture rendered as a beautiful image (serif on parchment) shared through `expo-sharing`. | Opt-in. Brings in new users organically. |
| **Store review prompt** | `expo-store-review` after the 3rd answered prayer or a 14-day streak, which are moments of delight. | Once per version. |

Later (post-v1): a home-screen **widget** showing today's prayer and streak, and an **Apple Watch / Wear** quick "Prayed" action.

---

### Phase 5 — Polish  ·  ~1 week

- **Empty states:** a small line-illustration set (candle, open book, sunrise) for empty Today, Requests (per status), History, Testimonies and Search.
- **Progress screen:** a calendar heatmap (month grid, coloured by session count) replaces the 90-day bar chart. Add a **today marker**, comparison to the previous period ("+3 days vs last month"), a top-category donut, and metrics that count up. Fixes F13 and M8.
- **Dark mode:** check the featured card's contrast (dark `featured #24382D` on canvas `#141715` is low); raise its surface or add a 1 px gold hairline.
- **Sound** (opt-in): a soft chime for Amen and the end of the timer.
- **Performance:** render the Requests list with `FlatList` / `SectionList` (it currently maps inside a `ScrollView`). Memoise `selectPrayerQueue`, `requestStats` and `prayerProgress` with `useMemo`.
- **Accessibility re-check after motion:** every animation has a Reduce Motion path. Toasts are announced, and Undo is reachable by screen reader. Dynamic Type works up to XXL (the type ramp must use `allowFontScaling` and wrap correctly).
- **App icon and splash refresh** to match the new fonts and icon style.

---

## 6. Roadmap & priorities

| Order | Work | Fixes | Impact | Effort |
|---|---|---|---|---|
| 1 | Tokens, fonts, icons, `PressableScale`, `Button`/`Chip`/`Toast` kit | V1–V5, M3 | ★★★★ | M |
| 2 | **Amen moment** (haptics, card choreography, undo toast) | M1, M2, M7 | ★★★★★ | M |
| 3 | Native tabs on Android, unified sheets, splash and skeletons | M6, F8, F10 | ★★★ | S–M |
| 4 | Requests redesign (segmented status, compact rows, swipe, search) | V3, V5, F7, M4 | ★★★★ | M |
| 5 | Prayer detail redesign + Delete + Answered CTA | F3, F4, F11 | ★★★★ | M |
| 6 | **Onboarding** + native reminder picker + deep-linked notifications | F1, F5, F6 | ★★★★★ | M |
| 7 | **Pray focus mode** | F2 | ★★★★★ | L |
| 8 | Streak, weekly goal, daily ring, **Testimonies** | F3 | ★★★★★ | M–L |
| 9 | Progress heatmap, milestones, weekly reflection, share cards | F13, M8 | ★★★ | M |
| 10 | Empty-state illustrations, sound, category palette, copy pass | V6, V7, F12 | ★★ | S |

**Suggested milestones**
- **v1.1 "Feels native"** (items 1–3): a visible jump in quality with no new features. About 3 weeks.
- **v1.2 "Easy every day"** (items 4–6). About 3 weeks.
- **v1.3 "A place to pray"** (items 7–8): the retention release. About 3 weeks.
- **v1.4 "Look what God has done"** (items 9–10).

---

## 7. How we'll know it worked

Track locally first. Add privacy-respecting analytics only if and when the user opts in.

| Metric | Today (estimate) | Target |
|---|---|---|
| Onboarding completion (first request + reminder set) | n/a | ≥ 70% |
| Day-7 retention | baseline | +50% relative |
| Days prayed per active week | baseline | ≥ 4 |
| % of prayers via Focus mode | 0% | ≥ 30% |
| Sessions with a duration logged | very low | ≥ 40% (automatic in Focus mode) |
| Requests marked Answered (per user, 30 days) | baseline | ×2 |

Qualitative check: put the build in front of 5 people from your fellowship. Watch them add a request, pray through Today, and mark one answered, without help. Note every hesitation.

---

## 8. Engineering notes

- **New dependencies** (install with `npx expo install`; versions are what SDK 58 bundles): `react-native-reanimated@4.7.1`, `react-native-worklets@0.13.0`, `react-native-gesture-handler@~3.3.0`, `expo-symbols@~58.0.5`, `expo-splash-screen@~58.0.14`, `expo-sharing`, `expo-store-review`, `expo-audio` (optional), `@expo-google-fonts/<serif>`, `@expo-google-fonts/<sans>`. Native modules mean a new development build (`eas build --profile development` or `npx expo run:android`). Expo Go won't be enough.
- Before implementing each phase, re-read the SDK 58 docs for the APIs involved (per `AGENTS.md`). In particular: native tabs on Android, Reanimated 4 layout and shared-element transitions, and `useLastNotificationResponse`.
- Keep routes in `src/app/`. New shared code goes in `src/components/`, `src/design/` and `src/motion/`.
- Add `src/app/onboarding.tsx` and `src/app/pray.tsx` (full-screen modal), plus `src/app/testimonies.tsx`.
- Extend `.maestro/` with flows for onboarding, Focus mode, swipe-to-pray, undo, and the answered sheet. Keep `tests/progress.mjs` green, and add a unit test for streak and grace-day logic (it's pure date maths and easy to get wrong across DST, as the existing test already guards against).
- Run `npm run lint` and `npx tsc --noEmit` after every phase.
