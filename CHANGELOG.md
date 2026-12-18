# Changelog

All notable changes to this project are recorded here, newest first.

## [Unreleased]

### Changed
- **Migrated the codebase from JavaScript to TypeScript.** All 104 source files are now `.ts` or `.tsx` (renamed with history preserved), including the Supabase edge function's `tasks.ts`.
- JSDoc type annotations became real types: component props, `useState` generics, casts and exported types such as `ButtonProps`, `ToastOptions` and `MenuItem`.
- `tsconfig.json` now checks `.ts`/`.tsx` (`allowImportingTsExtensions` on, `allowJs`/`checkJs` off). `strict` is still off.

### Added
- `src/types.ts`: the shared data model (`Book`, `PrayerRequest`, `PrayerLog`, `Scripture`, `Category`, sync operation types).
- A "TypeScript conventions" section in `AGENTS.md`.
- This changelog.

### Notes
- Modules loaded directly by Node (the tests and the edge function) import with explicit `.ts` extensions and `import type`; see `AGENTS.md`.
- Verified with `tsc --noEmit`, `expo lint`, the offline test suites, Metro exports for web, Android and iOS, and a manual run on an iPhone.
- Follow-up: turn on `strict` gradually. The data layer already passes `noImplicitAny`; screens and components do not.
