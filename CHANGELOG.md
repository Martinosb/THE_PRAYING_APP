# Changelog

All notable changes to this project are recorded here, newest first.

## [Unreleased]

### Changed
- **The app is now fully offline and private.** Prayers are stored only on the device. There are no accounts, servers or analytics, and the app makes no network requests of its own.
- Updated the Expo packages to the versions SDK 58 expects (`expo` 58.1, `expo-router` 58.1, `react-native` 0.88.2 and others).
- Turned off Android's automatic cloud backup (`android.allowBackup: false`), so data stays on the phone. Bumped the Android `versionCode` to 3 and the iOS `buildNumber` to 2.
- The card under the top prayer on Today now shows the next prayer, with its buttons, instead of a blank slab.
- The prayer screen's close and skip buttons no longer slide under the status bar.
- Rewrote the README and the store listing for the private, offline design.

### Added
- **Backup and restore** in Settings → Backup: a versioned JSON file with prayer requests, categories, scripture, prayer history and testimonies. Restore by **merging** (adds what is missing) or **replacing** (after a confirmation). Files are validated before anything changes.
- **Optional password protection** for backup files (scrypt and XChaCha20-Poly1305), with detection of wrong passwords and tampering.
- **PDF prayer journal** and **CSV spreadsheets** of requests or prayer history. CSV text is made safe against spreadsheet formula injection, and journal text is HTML-escaped.
- A **backup reminder** card on Today after two weeks without a backup, and again after a month with new prayers. Its button opens Settings, scrolls to Backup and highlights it.
- A draft privacy policy (`store/privacy-policy.md`) and a complete store listing (`store/listing.md`).
- Tests for backup, encryption, the reminder rule, the journal and CSV.

### Removed
- **The AI features**: suggested verses, guiding prompts, "Help me pray", "Add several at once" (voice capture), testimony drafting, weekly insights, themes and search by meaning. Along with them: the `ai` Edge Function, the KJV verse catalogue and its build script, and the `expo-audio` dependency and microphone permission.
- **Accounts and sync**: Google and email sign-in, the Supabase client, the sync queue, "import guest prayers", the sync tests and the `supabase/` folder.
- Last version with the server, accounts and AI: the tag `v1-cloud-ai` (also the branch `archive/cloud-sync`).

### Earlier in this release
- **Migrated the codebase from JavaScript to TypeScript.** All source files are now `.ts` or `.tsx` (renamed with history preserved).
- JSDoc type annotations became real types: component props, `useState` generics, casts and exported types such as `ButtonProps`, `ToastOptions` and `MenuItem`.
- `tsconfig.json` now checks `.ts`/`.tsx` (`allowImportingTsExtensions` on, `allowJs`/`checkJs` off). `strict` is still off.
- `src/types.ts`: the shared data model (`Book`, `PrayerRequest`, `PrayerLog`, `Scripture`, `Category`).
- A "TypeScript conventions" section in `AGENTS.md`, and this changelog.
- Modules loaded directly by Node (the tests) import with explicit `.ts` extensions and `import type`; see `AGENTS.md`.
- Follow-up: turn on `strict` gradually. The data layer already passes `noImplicitAny`; screens and components do not.
