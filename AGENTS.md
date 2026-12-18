This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Local testing

From the repository root, use Node.js 24 and run `npm ci`, `npm run lint`, and `npx tsc --noEmit`. Guest-mode tests work without an environment file. Use `npm run web` for a quick UI check. Test device reminders and other native behavior on Android or iOS.

### Android and ADB

1. Run `adb devices -l`. Reuse the intended emulator or authorized phone if it is listed as `device`. Use its serial explicitly when more than one device is connected.
2. If there is no running device, open **Android Studio → Device Manager** and start an AVD. If there is no saved AVD, create one with an Android system image that matches the host architecture. On this laptop the SDK is at `$HOME/Android/Sdk` and an Android 36.1 Google Play x86_64 image is installed. The earlier `emulator-5570` used a temporary AVD and may disappear after reboot. To list saved AVDs from the terminal, use `"$HOME/Android/Sdk/emulator/emulator" -list-avds`.
3. Build from the source you're testing. Use `npm run android` with the required Android SDK and NDK installed. The emulator's Android version is separate from the compile SDK required by Gradle. If the native toolchain is unavailable locally, the linked EAS project can produce a standalone APK with `npx eas-cli@latest build --platform android --profile preview`. Download the APK and record the source revision it was built from. Local files under `releases/` are ignored and may be from earlier builds.
4. To install and launch a standalone APK, substitute the serial reported by ADB and the path to your build:

   ```sh
   adb -s emulator-5570 shell getprop sys.boot_completed
   adb -s emulator-5570 install -r /path/to/current-build.apk
   adb -s emulator-5570 shell am start -W -n com.connexional.stillhour/.MainActivity
   adb -s emulator-5570 exec-out screencap -p > /tmp/praying-app-screen.png
   ```

   Wait for the boot property to return `1` before installing. If Android reports a signing mismatch, use a clean test emulator or an APK signed with the matching key. Uninstalling or clearing data erases the local prayer book.

5. On a dedicated test emulator, add sample requests in two categories. In **Requests**, switch categories, change the status filter, and return to **All**. Log a prayer, mark it answered, restart the app, and verify the changes persisted. For reminder changes, schedule a near-future reminder, allow notifications, background the app, and check the system tray.

### Maestro smoke test

Check `command -v maestro` and `java -version`. If the CLI is missing, use the [official Maestro installation guide](https://docs.maestro.dev/maestro-cli/how-to-install-maestro-cli). Maestro requires Java 17 or later, and Java 21 is available on this laptop.

Install the current APK on a **disposable emulator** first. The test starts by clearing the app's data and will erase any prayers stored on the target. Replace `emulator-5554` with that disposable emulator's serial from `adb devices -l`:

```sh
maestro --device emulator-5554 test .maestro/prayer.yaml
```

Maestro reports which steps passed or failed. The flow checks that a request can be created, prayed for, marked answered, and found after restarting the app. Run backend sync checks separately against a local Supabase instance using the setup in [README.md](README.md#verification).

## TypeScript conventions

- Source is TypeScript: `.tsx` for files with JSX, `.ts` otherwise. Shared data types (`PrayerRequest`, `Book`, `Category` and so on) live in `src/types.ts`; rows keep the snake_case names of the Supabase tables.
- `strict` is still off. New code should still be fully typed (no implicit `any` in new files), and `src/book.ts`, `src/prayer-stats.ts`, `src/categories.ts`, `src/habits/` and `src/ai/payloads.ts` already pass `noImplicitAny`.
- Modules that `tests/*.mjs` or the Supabase edge function load directly (`src/book.ts`, `src/prayer-stats.ts`, `src/categories.ts`, `src/ai/payloads.ts`, `src/habits/{milestones,paths,streak,verses,week-summary}.ts`, `supabase/functions/ai/tasks.ts`) run through Node's type stripping, not Metro. Inside them, import relative files with an explicit `.ts` extension, use `import type` for type-only imports, and avoid enums, namespaces and constructor parameter properties. Everything else imports without an extension.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
