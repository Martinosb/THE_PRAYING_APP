# The Praying App

A quiet place to carry your prayers. Keep the people and needs on your heart, pray for them one at a time, build a gentle daily rhythm, and remember how God answers. Offline-first, for Android and iOS.

<p>
  <img src="docs/screenshots/today.png" alt="Today: a greeting, today's progress, the featured prayer card with Pray, Prayed and Skip, and the list of what's next" width="200">
  <img src="docs/screenshots/pray.png" alt="Pray mode: a full-screen page for one request with a prompt, a note button and Amen" width="200">
  <img src="docs/screenshots/journey.png" alt="Journey: the streak, this week's goal and lifetime totals" width="200">
  <img src="docs/screenshots/requests.png" alt="Requests grouped by category, with status, category and sort controls" width="200">
</p>

*Mobile-width browser previews with sample prayers. Dark mode is also supported.*

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm start
```

Open an Android or iOS development build from Expo. Use `npm run android` with the Android SDK and an emulator or connected device. Use `npm run ios` on macOS with Xcode. For a browser preview, run `npm run web`. Daily device reminders are available in the native apps.

Guest mode works without an account or environment file.

### Connect the prayer portal

Copy `.env.example` to `.env` and use the same Supabase project as the portal, with its publishable or legacy anon key. Expo embeds these values into the app bundle. The backend needs the portal migrations for `portal_categories`, `portal_prayer_requests`, `portal_prayer_logs`, and `portal_scriptures`, including their grants and row-level policies.

For Google sign-in, enable the Google provider in that project and add `stillhour://auth-callback` to its [redirect URL allowlist](https://supabase.com/docs/guides/auth/redirect-urls). For browser testing, also add the exact web callback URL, such as `http://localhost:8081/auth-callback` or the deployed HTTPS origin followed by `/auth-callback`. Use an installed native build for the custom scheme on iOS and Android. Expo Go supports the guest and email/password flows.

## Design and implementation

The interface follows the [UI maturity plan](docs/design/ui-maturity-plan.md); [progress](docs/design/progress.md) records what is done and what still needs a device check.

- **Today is one prayer at a time.** The featured card is the top of a small deck. Swipe right or tap ✓ when you've prayed, swipe left to skip. A short "Amen" moment, a haptic and confetti mark each prayer, and every change can be undone from the toast.
- **Pray mode** opens a quiet, full-screen session: an optional breathing intro, one request per page with its scripture and a prompt, notes, an optional quiet timer, and a summary. Time spent is logged automatically.
- **A gentle rhythm, not guilt.** Streaks forgive one isolated missed day per week. A weekly goal (3 to 7 days), a 16-week calendar, milestones and a Monday reflection live on the Journey tab.
- **Answered prayers are remembered.** Marking a request answered asks how it was answered, celebrates the moment and keeps a testimony. Testimonies can be shared as an image card.
- **Reminders are personal.** Several daily times, each naming a request that's waiting, plus an optional evening nudge when a streak is at risk. Titles can be hidden from the lock screen. Tapping a reminder opens Today or Pray.
- **Categories and requests.** Search titles, details and scripture. Filter by status and category, and sort four ways. Swipe a row to pray, pin or archive. Requests and empty categories can be deleted.
- **Local writes come before network requests.** Each book and its pending writes are stored together (SQLite on native). Deletes are sent after creates and updates, children first. Testimony notes and queue preferences are kept on the device and survive sync.
- **The UI adapts to the platform.** Native tabs on iOS and Android, SF Symbols and Material Symbols, form sheets on iOS and draggable sheets elsewhere, and Liquid Glass header buttons where available. Every animation has a Reduce Motion path, and controls have accessible labels and actions.

## Verification

```sh
npm run lint
npx tsc --noEmit
TZ=America/New_York node tests/progress.mjs
TZ=America/New_York node tests/habits.mjs
node tests/sync-order.mjs
```

`tests/habits.mjs` covers streaks, grace days, weeks, milestones and request deletion. `tests/sync-order.mjs` checks that deletes reach the server after creates, children first.

This version was tested in the browser without an environment file: onboarding, request creation, the Today card, Pray mode, pinning and skipping, answered prayers with their celebration, milestones, and persistence after a reload. Haptics, native tabs, sheets, reminders and swipe gestures need a run on Android and iOS; [progress](docs/design/progress.md) lists what to check.

The [first-run flow](.maestro/prayer.yaml) goes through onboarding, prays from the Today card, marks the request answered and checks it after a restart. The [prayer queue flow](.maestro/prayer-queue.yaml) checks pinning, skipping, one-tap prayer logging, and persistence after a restart. Use a fresh guest book on a test emulator. The flow creates two sample requests and captures screenshots of the queue.

```sh
maestro --device <serial> test -e APP_ID=com.connexional.stillhour .maestro/prayer-queue.yaml
```

For an Android Expo Go run, open the project in Expo Go on the emulator first. Use a test session with an empty guest book and pass the Expo Go app ID.

```sh
maestro --device <serial> test -e APP_ID=host.exp.exponent .maestro/prayer-queue.yaml
```

To test sign-in, account isolation, request edits, and sync retries, start a disposable local Supabase instance with the portal migrations and email confirmation disabled. Run [the integration test](tests/sync.mjs) using its client key.

```sh
TEST_SUPABASE_ANON_KEY=<local-anon-key> node tests/sync.mjs
```

## Build profiles

| Profile | Output |
| --- | --- |
| `preview` | Installable Android APK |
| `production` | Android App Bundle or signed iOS release with distribution credentials |
| `simulator` | iOS Simulator build |
| `device-archive` | Unsigned iOS device archive for the publisher |

Run `npx eas-cli@latest build --platform android --profile preview` for an Android preview build. If you fork the app, configure an EAS project you own. The existing app identifier is retained for upgrades from earlier builds. Store releases require a reachable production backend for live sync and Apple distribution credentials for iOS.
