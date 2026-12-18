<div align="center">

<img src="assets/icon.png" alt="The Praying App icon" width="96" height="96">

# The Praying App

**A quiet place to carry your prayers.**

A private, offline prayer companion for iOS and Android. Keep the people and needs on your heart, pray for them one at a time, build a gentle daily rhythm, and remember how God answers. Your prayers never leave your phone.

![Expo SDK 58](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white)
![React Native 0.88](https://img.shields.io/badge/React%20Native-0.88-61DAFB?logo=react&logoColor=black)
![Reanimated 4](https://img.shields.io/badge/Reanimated-4-6C47FF)
![Private](https://img.shields.io/badge/data-stays%20on%20your%20phone-3ECF8E)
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
- [Privacy and backup](#privacy-and-backup)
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

- **Private by design.** No account, no server, no analytics. Everything you write is stored on your phone, and the app makes no network requests of its own. Nobody, including the developer, can read your prayers.
- **Works completely offline.** Every write goes straight to on-device storage, so the app behaves the same on a plane as it does on Wi-Fi.
- **Your data, portable.** Export your requests, prayer history and testimonies to a file you keep, and restore them on a new phone. The backup is a plain, versioned JSON file you can open and read.
- **A custom design system.** Design tokens, a type ramp built on Newsreader and Inter, platform symbols (SF Symbols on iOS, Material Symbols on Android and web), light and dark palettes, and about 30 reusable components.
- **Motion with intent.** Built on Reanimated 4 and Gesture Handler 3: swipeable cards and rows, spring physics, collapsing headers, draggable sheets, confetti and haptics. Every animation respects Reduce Motion.
- **Habit design without guilt.** Streaks with weekly grace days, weekly goals, milestones, celebrations, and personalised reminders that open the right screen.
- **Platform-native details.** Native tabs on iOS and Android, Liquid Glass controls on iOS 26 with fallbacks, iOS form sheets, the splash screen held until fonts and data are ready, and accessible labels and actions throughout.
- **Tested.** Unit tests for date maths, streaks and backup and restore, plus end-to-end Maestro flows for the core journeys.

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

**Reminders**
- Several daily reminders, each naming a request that's waiting, and a gentle evening nudge when a streak is at risk.
- A privacy mode hides request titles on the lock screen. Tapping a reminder opens Today or Pray mode.

## Privacy and backup

The Praying App has no accounts, no server and no analytics. Prayers are some of the most personal things a person writes, so they stay on the device they were written on.

- **Nothing is uploaded.** The app makes no network requests of its own. Reminders are scheduled on the phone, and the only things that leave it are files you choose to share.
- **No sign-in.** There is nothing to log into, and nothing to leak, sell or hand over.
- **Back up on your terms.** In **Settings → Backup**, choose what to include (prayer requests with their categories and scripture, prayer history, testimonies) and export a file. Save it to your own files or cloud drive.
- **Optional password.** Turn on **Protect with a password** and the file is encrypted on your phone before it is shared. Cloud drives and email only ever see unreadable data. If the password is lost, the backup can't be opened, and nobody can recover it for you.
- **A gentle reminder.** Prayers live only on the phone, so Today shows a quiet card, after two weeks without a backup and again after a month with new prayers written, with a **Back up now** button. **Not now** hides it for two weeks, and it never appears for an empty book.
- **Restore anywhere.** Import a backup on a new phone. **Merge** adds what's missing and never changes what's there (a category with the same name joins the one you have). **Replace** swaps your prayer book for the backup, after a confirmation.
- **Safe to open.** Backup files are checked before anything changes. A wrong password, a damaged or edited file, a file that isn't a backup, or one from a newer version of the app is rejected with a clear message.

**Other ways to keep your prayers.** Besides the restorable backup, **Settings → Backup** can make a **PDF journal** (a readable keepsake, grouped by category, with answered prayers, testimonies and prayer history) and a **spreadsheet** (CSV) of your requests or prayer history for Excel or Google Sheets. These are for reading and keeping, and can't be restored into the app. They aren't password protected, so keep them somewhere private.

Because nothing is stored elsewhere, **deleting the app deletes your prayers**. Export a backup from time to time.

## Tech stack

| Layer | Technology |
| --- | --- |
| App framework | [Expo SDK 58](https://docs.expo.dev), React Native 0.88, React 19 |
| Navigation | Expo Router: file-based routes, native tabs, form sheets, protected routes |
| Animation and gestures | React Native Reanimated 4, Gesture Handler 3, react-native-svg |
| UI | Custom design system, expo-symbols, Newsreader and Inter fonts, expo-glass-effect, expo-blur |
| Local data | expo-sqlite key-value store (native), localStorage (web) |
| Backup and export | expo-file-system, expo-sharing and expo-print (PDF), a versioned JSON file; optional encryption with scrypt and XChaCha20-Poly1305 ([@noble/ciphers](https://github.com/paulmillr/noble-ciphers), [@noble/hashes](https://github.com/paulmillr/noble-hashes)) |
| Device APIs | expo-notifications, expo-haptics, expo-sharing, react-native-view-shot, expo-keep-awake, expo-store-review |
| Quality | ESLint (Expo config with React Compiler rules), TypeScript, Node test runner, Maestro |
| Delivery | EAS Build and EAS Submit |

## Architecture

```mermaid
flowchart LR
  UI["Screens<br/>(Expo Router)"] --> Actions["Prayer actions<br/>haptics · toasts · undo"]
  Actions --> Book["Book state<br/>useBook()"]
  Book --> Store[("On-device store<br/>SQLite / localStorage")]
  Book --> Habits["Habit engine<br/>streaks · goals · milestones"]
  Habits --> UI
  Book --> Reminders["Reminder planner<br/>14-day schedule"]
  Book <-->|"export / import"| Backup["Backup file<br/>versioned JSON"]
```

- **Local only.** The book (categories, requests, logs and scriptures), plus testimonies and queue preferences, is saved on the device. There is no backend.
- **One change at a time.** Edits go through a single queue, so two quick changes never overwrite each other.
- **Pure, tested logic.** Streaks, grace days, weeks, milestones, the prayer queue and backup and restore are plain functions with no UI dependencies, covered by unit tests.
- **Backups are validated.** `src/backup.ts` checks every file before it touches the book, so a bad or newer file can never half-apply. `src/backup-crypto.ts` seals a file with a key stretched from the password, and refuses wrong passwords and tampering.

## Getting started

### Prerequisites

- Node.js 24 and npm
- For native builds: Android Studio with an emulator, or Xcode on macOS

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

No account or environment file is needed. Every library the app uses is included in Expo Go (`npx expo start --go`). For the full native experience, run a native build with `npm run android` or `npm run ios`.

> After pulling new changes, run `npm ci` again. A `PluginError: Failed to resolve plugin` message means `node_modules` is out of date.

## Scripts and shortcuts

| Command | What it does |
| --- | --- |
| `npm start` | Start the Expo dev server |
| `npm run android` | Build and run a native Android development build |
| `npm run ios` | Build and run a native iOS development build (macOS) |
| `npm run web` | Run in the browser |
| `npm run lint` | Lint with ESLint (Expo and React Compiler rules) |
| `npx tsc --noEmit` | Type-check the project |
| `npx expo install <pkg>` | Add a dependency at the version that matches the SDK |
| `npx expo install --fix` | Fix any dependency versions that don't match the SDK |
| `npx expo-doctor` | Diagnose dependency and config problems |

## Testing

```sh
npm run lint
npx tsc --noEmit
TZ=America/New_York node tests/progress.mjs   # progress statistics across a DST change
TZ=America/New_York node tests/habits.mjs     # streaks, grace days, weeks, milestones, deletes
node tests/backup.mjs                         # backup files: create, validate, merge and replace
node tests/backup-crypto.mjs                  # password protection: wrong password, tampering, hostile files
node tests/backup-reminder.mjs                # when to nudge for a backup
node tests/journal.mjs                        # PDF journal: sections, scope and HTML escaping
node tests/csv.mjs                            # spreadsheets: quoting and formula safety
```

**End-to-end ([Maestro](https://docs.maestro.dev)).** Run these on a disposable emulator, because they clear the app's data.

```sh
maestro --device <serial> test .maestro/prayer.yaml
maestro --device <serial> test -e APP_ID=com.connexional.stillhour .maestro/prayer-queue.yaml
```

- `prayer.yaml` goes through onboarding, prays from Today, marks the request answered and checks that everything persists after a restart.
- `prayer-queue.yaml` covers pinning, skipping, showing skipped prayers and finishing the day.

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
│   ├── onboarding.tsx      First-run flow
│   ├── pray.tsx            Focus mode
│   ├── celebrate.tsx       Answered prayers and milestones
│   └── new.tsx, session.tsx, scripture.tsx, category.tsx, answered.tsx  Form sheets
├── components/             Design system components (Text, Button, Chip, Toast, TodayCard…)
├── design/                 Tokens (spacing, type, motion) and fonts
├── habits/                 Streaks, milestones, verses, insights (pure logic)
├── motion/                 Haptics and layout transition helpers
├── book.ts                 Data model and operations
├── state.ts                On-device book state
├── backup.ts               Backup files: create, validate and restore
├── backup-crypto.ts        Password protection for backup files
├── journal.ts              The printable PDF journal (HTML builder)
├── csv.ts                  Spreadsheet exports
├── reminders.ts            Notification planning and routing
└── theme.tsx               Light and dark palettes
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
