<div align="center">

<img src="assets/icon.png" alt="The Praying App icon" width="96" height="96">

# The Praying App

**A quiet place to carry your prayers.**

An offline-first prayer companion for iOS and Android. Keep the people and needs on your heart, pray for them one at a time, build a gentle daily rhythm, and remember how God answers.

![Expo SDK 58](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white)
![React Native 0.88](https://img.shields.io/badge/React%20Native-0.88-61DAFB?logo=react&logoColor=black)
![Reanimated 4](https://img.shields.io/badge/Reanimated-4-6C47FF)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Auth-3ECF8E?logo=supabase&logoColor=white)
![Platforms](https://img.shields.io/badge/platforms-iOS%20%7C%20Android%20%7C%20Web-193C33)
![License: MIT](https://img.shields.io/badge/license-MIT-E3B35C)

<img src="docs/screenshots/today.jpg" alt="Today screen" width="220">&nbsp;
<img src="docs/screenshots/pray-request.jpg" alt="Pray mode" width="220">&nbsp;
<img src="docs/screenshots/journey.jpg" alt="Journey" width="220">

</div>

---

## Contents

- [Highlights](#highlights)
- [Screenshots](#screenshots)
- [Features](#features)
- [AI companion](#ai-companion)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Scripts and shortcuts](#scripts-and-shortcuts)
- [Testing](#testing)
- [Building and releasing](#building-and-releasing)
- [Project structure](#project-structure)
- [Design](#design)
- [License](#license)

## Highlights

- **Full-stack mobile app.** Expo and React Native on the client, Supabase (Postgres, row-level security and auth) on the server, and a hand-written sync engine between them.
- **Offline first.** Every write lands in on-device SQLite before any network call. A queue of pending operations syncs on launch, on foreground, every minute while open, and on demand. It survives restarts, retries safely and never duplicates records.
- **A custom design system.** Design tokens, a type ramp built on Newsreader and Inter, platform symbols (SF Symbols on iOS, Material Symbols on Android and web), light and dark palettes, and about 30 reusable components.
- **Motion with intent.** Built on Reanimated 4 and Gesture Handler 3: swipeable cards and rows, spring physics, collapsing headers, draggable sheets, confetti and haptics. Every animation respects Reduce Motion.
- **Habit design without guilt.** Streaks with weekly grace days, weekly goals, milestones, celebrations, and personalised reminders that open the right screen.
- **Platform-native details.** Native tabs on iOS and Android, Liquid Glass controls on iOS 26 with fallbacks, iOS form sheets, the splash screen held until fonts and data are ready, and accessible labels and actions throughout.
- **Tested.** Unit tests for date maths, streaks and sync ordering, plus end-to-end Maestro flows for the core journeys.

## Screenshots

### Today: one prayer at a time

| Today | Amen moment | Up next | Verse of the day |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/today.jpg" width="190"> | <img src="docs/screenshots/today-amen.jpg" width="190"> | <img src="docs/screenshots/today-up-next.jpg" width="190"> | <img src="docs/screenshots/today-verse.jpg" width="190"> |

### Pray mode: a focused session

| Breathe | Pray | Add a note | Summary |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/pray-breathe.jpg" width="190"> | <img src="docs/screenshots/pray-request.jpg" width="190"> | <img src="docs/screenshots/pray-note.jpg" width="190"> | <img src="docs/screenshots/pray-summary.jpg" width="190"> |

### Requests

| Grouped list | Search | Request | History |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/requests.jpg" width="190"> | <img src="docs/screenshots/requests-search.jpg" width="190"> | <img src="docs/screenshots/request-detail.jpg" width="190"> | <img src="docs/screenshots/request-history.jpg" width="190"> |

### Journey and answered prayers

| Streak and goal | Calendar and milestones | Testimonies | Answered |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/journey.jpg" width="190"> | <img src="docs/screenshots/journey-calendar.jpg" width="190"> | <img src="docs/screenshots/testimonies.jpg" width="190"> | <img src="docs/screenshots/celebrate-answered.jpg" width="190"> |

### Sheets, menus and settings

| New request | Prayer note | Answered prayer | Actions menu |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/sheet-new-request.jpg" width="190"> | <img src="docs/screenshots/sheet-prayer-note.jpg" width="190"> | <img src="docs/screenshots/sheet-answered.jpg" width="190"> | <img src="docs/screenshots/request-menu.jpg" width="190"> |

### Onboarding

| Welcome | Categories | Rhythm | Ready |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/onboarding-welcome.jpg" width="190"> | <img src="docs/screenshots/onboarding-categories.jpg" width="190"> | <img src="docs/screenshots/onboarding-rhythm.jpg" width="190"> | <img src="docs/screenshots/onboarding-ready.jpg" width="190"> |

### Dark mode

| Today | Journey | Request | Pray |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/dark-today.jpg" width="190"> | <img src="docs/screenshots/dark-journey.jpg" width="190"> | <img src="docs/screenshots/dark-request-detail.jpg" width="190"> | <img src="docs/screenshots/dark-pray.jpg" width="190"> |

<sub>Screenshots come from the web build at phone size with sample data. Native builds add system tab bars, sheets, haptics and Liquid Glass controls.</sub>

## Features

**Today**
- A deck of today's prayers. The queue puts pinned requests first, then the ones waiting longest.
- Swipe right or tap ✓ when you've prayed; swipe left to skip. Each prayer gets an "Amen" moment, confetti, a haptic and an **Undo** toast.
- A daily progress ring, streak chip, week strip, verse of the day and a Monday reflection on the week before.

**Pray mode**
- A distraction-free, full-screen session with an optional three-breath intro.
- One request per page, with its scripture and a guiding prompt. Notes can be added while praying.
- An optional quiet timer and a summary at the end. Minutes are logged automatically, and the screen stays awake.

**Requests**
- Categories with colours and presets. Filter by status and category, sort four ways, and search titles, details and scripture.
- Swipe a row to pray, pin or archive. Requests and empty categories can be deleted.
- A detail screen with stats, scripture cards, a prayer history timeline and a sticky action bar.

**Journey**
- Streaks with one grace day a week, a weekly goal from 3 to 7 days, and a 16-week calendar heatmap.
- 16 milestones, each celebrated once, plus a breakdown of where your prayers go.
- Answered prayers become testimonies, which can be shared as image cards.

**Reminders and accounts**
- Several daily reminders, each naming a request that's waiting, and a gentle evening nudge when a streak is at risk.
- A privacy mode hides request titles on the lock screen. Tapping a reminder opens Today or Pray mode.
- Guest mode works with no account. Sign in with Google or email to sync across devices, and import your guest prayers when you do.

**AI companion (optional, with Groq)**
- Verse suggestions for each request, chosen from a bundled King James catalog so scripture is never invented.
- A guiding line for each request in Pray mode, and a short drafted prayer under **Help me pray**.
- **Add several at once**: speak or paste, and requests are split out with categories for you to review.
- Help writing testimonies, a reflection on last week, themes across your requests, and search by meaning.

## AI companion

The AI features are off until the person turns them on in **Settings → AI companion**, and they need a signed-in account. Each one also works as an opt-in card where it appears, so the app behaves exactly as before for anyone who leaves AI off.

| Feature | Where | Task |
| --- | --- | --- |
| Verse suggestions | Add scripture sheet | `scriptures` |
| Guiding line per request | Pray mode | `prompts` |
| Add several at once (voice or text) | New request → Add several | `transcribe`, `parse` |
| Help me pray | Request screen and menu | `prayer` |
| Testimony writing | Answered sheet | `testimony` |
| Last week, reflected | Journey (and Today’s weekly card) | `reflection` |
| Themes in your prayers | Journey | `themes` |
| Search by meaning | Requests search | `search` |

```mermaid
flowchart LR
  App["App<br/>src/ai/"] -->|"user's session token"| Fn["Supabase Edge Function<br/>supabase/functions/ai"]
  Fn -->|"GROQ_API_KEY"| Groq["Groq<br/>chat + Whisper"]
  Fn --> Usage[("ai_usage<br/>daily counts only")]
```

- **The Groq key never ships in the app.** The app calls the `ai` Edge Function with the signed-in user’s token. The function checks the token, counts the request against a daily limit and calls Groq.
- **Nothing is stored on the server** except a per-user daily request count. Results are cached on the device (`src/ai/cache.js`) and cleared when AI is turned off.
- **Scripture can’t be made up.** The model only picks ids from `supabase/functions/ai/kjv-catalog.json` (234 verses with topics). The verse text always comes from that file.
- **Output is checked.** `supabase/functions/ai/tasks.js` builds every prompt, keeps the person’s text inside a data block the model is told not to obey, and validates each reply (indexes in range, no duplicates, length limits) before it reaches the app.

### Set it up

1. Create the usage table and function: run [`supabase/migrations/20261202000000_ai_usage.sql`](supabase/migrations/20261202000000_ai_usage.sql) in the SQL editor, or `npx supabase db push`.
2. Create a key at [console.groq.com](https://console.groq.com) and store it as a secret:

   ```sh
   npx supabase secrets set GROQ_API_KEY=<your-groq-key>
   ```

3. Deploy the function: `npx supabase functions deploy ai`.
4. Voice capture uses `expo-audio`, a native module, so build a new development or EAS build after pulling this change.

Optional secrets:

| Secret | Default | Purpose |
| --- | --- | --- |
| `GROQ_CHAT_MODEL` | `llama-3.3-70b-versatile` | Chat model for every text task. Check [Groq’s model list](https://console.groq.com/docs/models) and pick one that supports JSON mode. |
| `GROQ_TRANSCRIBE_MODEL` | `whisper-large-v3-turbo` | Speech-to-text model. |
| `AI_DAILY_LIMIT` | `80` | AI requests per person per day. |

To rebuild the verse catalog from a public-domain KJV JSON file (for example `thiagobodruk/bible`’s `en_kjv.json`), edit the list in `scripts/build-kjv-catalog.py` and run:

```sh
python3 scripts/build-kjv-catalog.py en_kjv.json supabase/functions/ai/kjv-catalog.json
```

## Tech stack

| Layer | Technology |
| --- | --- |
| App framework | [Expo SDK 58](https://docs.expo.dev), React Native 0.88, React 19 |
| Navigation | Expo Router: file-based routes, native tabs, form sheets, protected routes |
| Animation and gestures | React Native Reanimated 4, Gesture Handler 3, react-native-svg |
| UI | Custom design system, expo-symbols, Newsreader and Inter fonts, expo-glass-effect, expo-blur |
| Local data | expo-sqlite key-value store (native), localStorage (web) |
| Backend | Supabase: Postgres with row-level security, Auth with Google OAuth and email, and an Edge Function for AI |
| AI | Groq (chat completions in JSON mode, Whisper speech-to-text) through the `ai` Edge Function |
| Device APIs | expo-audio, expo-notifications, expo-haptics, expo-sharing, react-native-view-shot, expo-keep-awake, expo-store-review |
| Quality | ESLint (Expo config with React Compiler rules), TypeScript checking of JavaScript, Node test runner, Maestro |
| Delivery | EAS Build and EAS Submit |

## Architecture

```mermaid
flowchart LR
  UI["Screens<br/>(Expo Router)"] --> Actions["Prayer actions<br/>haptics · toasts · undo"]
  Actions --> Book["Book state<br/>useBook()"]
  Book --> Store[("On-device store<br/>SQLite / localStorage")]
  Book --> Queue["Pending operations<br/>create · update · delete"]
  Queue -->|"sync on launch, foreground,<br/>every minute, on demand"| Supabase[("Supabase<br/>Postgres + RLS")]
  Supabase -->|"fresh snapshot"| Book
  Book --> Habits["Habit engine<br/>streaks · goals · milestones"]
  Habits --> UI
  Book --> Reminders["Reminder planner<br/>14-day schedule"]
```

- **Local first.** The book (categories, requests, logs and scriptures) and its pending operations are saved together, so the app works fully offline.
- **Ordered sync.** Creates and updates go out parent-first, then deletes go out children-first. Stable client-generated IDs make every retry idempotent. After a sync, local changes made in the meantime are replayed on top of the server snapshot.
- **Pure, tested logic.** Streaks, grace days, weeks, milestones, the prayer queue and sync ordering are plain functions with no UI dependencies, covered by unit tests.
- **Device-only data.** Queue preferences and testimony notes are kept on the device and preserved through sync and guest import.

## Getting started

### Prerequisites

- Node.js 24 and npm
- For native builds: Android Studio with an emulator, or Xcode on macOS
- Optional: a [Supabase](https://supabase.com) project, for sign-in and sync

### Install and run

```sh
git clone https://github.com/Martinosb/THE_PRAYING_APP.git
cd THE_PRAYING_APP
npm ci
npm start
```

Then press:

| Key | Action |
| --- | --- |
| `a` | Open on an Android emulator or device |
| `i` | Open in the iOS Simulator (macOS) |
| `w` | Open in the browser |
| `r` | Reload the app |
| `m` | Toggle the developer menu |
| `j` | Open the JavaScript debugger |

Guest mode needs no account or environment file. Every library the app uses is included in Expo Go (`npx expo start --go`). For the full native experience, run a native build with `npm run android` or `npm run ios`.

> After pulling new changes, run `npm ci` again. A `PluginError: Failed to resolve plugin` message means `node_modules` is out of date.

### Connect Supabase (optional)

1. Copy `.env.example` to `.env`. Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` to your project's URL and publishable (anon) key.
2. Create the `portal_categories`, `portal_prayer_requests`, `portal_prayer_logs` and `portal_scriptures` tables, with row-level security policies that let users read, write and **delete** only their own rows.
3. For Google sign-in, enable the Google provider and add `stillhour://auth-callback` to the redirect allowlist. For web, also add `http://localhost:8081/auth-callback`.

Expo embeds `EXPO_PUBLIC_` values in the app bundle, so only ever use the publishable key.

## Scripts and shortcuts

| Command | What it does |
| --- | --- |
| `npm start` | Start the Expo dev server |
| `npm run android` | Build and run a native Android development build |
| `npm run ios` | Build and run a native iOS development build (macOS) |
| `npm run web` | Run in the browser |
| `npm run lint` | Lint with ESLint (Expo and React Compiler rules) |
| `npx tsc --noEmit` | Type-check the JavaScript |
| `npx expo install <pkg>` | Add a dependency at the version that matches the SDK |
| `npx expo install --fix` | Fix any dependency versions that don't match the SDK |
| `npx expo-doctor` | Diagnose dependency and config problems |

## Testing

```sh
npm run lint
npx tsc --noEmit
TZ=America/New_York node tests/progress.mjs   # progress statistics across a DST change
TZ=America/New_York node tests/habits.mjs     # streaks, grace days, weeks, milestones, deletes
node tests/sync-order.mjs                     # sync sends deletes after creates, children first
node tests/ai.mjs                             # AI prompts, reply checks, verse catalog and book inputs
```

**End-to-end ([Maestro](https://docs.maestro.dev)).** Run these on a disposable emulator, because they clear the app's data.

```sh
maestro --device <serial> test .maestro/prayer.yaml
maestro --device <serial> test -e APP_ID=com.connexional.stillhour .maestro/prayer-queue.yaml
```

- `prayer.yaml` goes through onboarding, prays from Today, marks the request answered and checks that everything persists after a restart.
- `prayer-queue.yaml` covers pinning, skipping, showing skipped prayers and finishing the day.

**Sync integration.** This test runs against a local Supabase instance:

```sh
TEST_SUPABASE_ANON_KEY=<local-anon-key> node tests/sync.mjs
```

## Building and releasing

Builds run in the cloud with [EAS](https://docs.expo.dev/eas/). No local Xcode or Android Studio is needed.

```sh
npx eas-cli@latest build --profile preview --platform android       # installable APK
npx eas-cli@latest build --profile production --platform all        # store builds
npx eas-cli@latest submit --platform all                            # submit to the stores
```

| Profile | Output |
| --- | --- |
| `preview` | Installable Android APK |
| `production` | Android App Bundle and signed iOS build |
| `simulator` | iOS Simulator build |
| `device-archive` | Unsigned iOS device archive |

## Project structure

```
src/
├── app/                    Routes (Expo Router)
│   ├── (book)/             Tabs: Today, Requests, Journey, Settings
│   ├── onboarding.js       First-run flow
│   ├── pray.js             Focus mode
│   ├── celebrate.js        Answered prayers and milestones
│   └── new.js, quick-add.js, help-pray.js, session.js, scripture.js, category.js, answered.js   Form sheets
├── ai/                     AI companion: server calls, caching, inputs, voice and shared UI
├── components/             Design system components (Text, Button, Chip, Toast, TodayCard…)
├── design/                 Tokens (spacing, type, motion) and fonts
├── habits/                 Streaks, milestones, verses, insights (pure logic)
├── motion/                 Haptics and layout transition helpers
├── book.js                 Data model, operations and Supabase sync
├── state.js                Local-first book state and the sync loop
├── reminders.js            Notification planning and routing
└── theme.js                Light and dark palettes
supabase/functions/ai/      Edge Function: auth, limits, Groq calls, prompts and the KJV catalog
supabase/migrations/        Database changes (AI usage counts)
scripts/                    Tools, such as the KJV catalog builder
tests/                      Unit and integration tests
.maestro/                   End-to-end flows
docs/design/                UI audit, plan and implementation notes
```

## Design

The interface came out of a full UI and UX audit, which turned into a phased plan: design foundations, motion, flows, a focus mode, and habit and reward mechanics.

- [UI maturity plan](docs/design/ui-maturity-plan.md): the audit findings and the design direction
- [Implementation notes](docs/design/progress.md): architecture decisions and the device checklist

The design principles were one primary action per screen, a visible response to every tap, motion that explains rather than decorates, and rewards for faithfulness that never shame.

## License

[MIT](LICENSE) © 2026 Martin ([@Martinosb](https://github.com/Martinosb))
