# The Praying App

An offline-first prayer book for Android and iOS. Capture prayer requests, organize them by category, and mark when you pray or when a prayer is answered. Set a daily reminder and see the days you prayed this week.

<p>
  <img src="docs/screenshots/today.png" alt="Today screen showing a featured prayer and the weekly prayer rhythm" width="270">
  <img src="docs/screenshots/requests.png" alt="Requests screen filtered to the School category, with Active status selected" width="270">
</p>

*Mobile-width browser previews with sample prayers.*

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

- **Categories come first.** Manage categories from Requests, with presets, colors, descriptions, and request counts. Edit a request to change its category, title, or details.
- **Prayer history follows the device calendar.** The one-tap action records a prayer once per request per day. Detailed logs can record additional sessions with a date, time, duration, and note. Each request can also hold scriptures and quotes.
- **Progress works offline.** Open it from Today for 7-, 30-, and 90-day views of prayer activity, categories, and overdue requests. Minutes appear when sessions have durations.
- **Local writes come before network requests.** The native app stores each book and its pending writes together in SQLite. A signed-in account has a separate book from the guest book, and users choose when to import guest prayers.
- **Sync retries while the app is in use.** It runs on launch, on foregrounding, once a minute while active, and on demand. Stable record IDs let the app retry inserts without duplicating them. The server’s row-level policies govern access to each account’s prayers.
- **The UI adapts to the platform.** Expo Router powers navigation. iOS uses native tabs and Liquid Glass controls where supported, with an opaque fallback for Reduce Transparency and older versions.

## Verification

```sh
npm run lint
npx tsc --noEmit
TZ=America/New_York node tests/progress.mjs
```

A fresh checkout was tested in the browser without an environment file. Guest startup, request creation, prayer logging, and category filtering all passed. The Android reminder was also tested through notification delivery. The iOS simulator build has compiled, and the repository includes a [Maestro flow](.maestro/prayer.yaml) to run on an iOS simulator.

The [prayer queue flow](.maestro/prayer-queue.yaml) checks pinning, skipping, one-tap prayer logging, and persistence after a restart. Use a fresh guest book on a test emulator. The flow creates two sample requests and captures screenshots of the queue.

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
