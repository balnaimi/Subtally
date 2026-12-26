# Architecture

Subtally is an Electron desktop application with three processes and one shared TypeScript layer.

```
src/
├── main/       Electron main process — lifecycle, SQLite, backups, tray, reminders, IPC, updater
├── preload/    contextBridge — exposes a narrow typed `window.api`
├── shared/     types, date/format helpers, locales and settings keys used by both sides
└── renderer/   React UI — pages, components, hooks, lib helpers, local SQLite access layer, CSS
```

## Process model

- **Main** (`src/main/index.ts`) owns the database handle, migrations, backup exports/imports,
  snapshots, PIN hashing, notifications, tray and window lifecycle. Electron's app identity is set
  to `Subtally` before any user-data path is derived. On first launch, `profileMigration.ts` copies
  a pre-5.0 profile database (`ishtarkati.db` under the old app-data folder) into the new profile
  when the new database is absent, leaving the old folder untouched.
- **Preload** (`src/preload/index.ts`) exposes `window.api` through `contextBridge`. Renderer sandbox,
  context isolation and no Node integration are enforced by `createWindow()`. `src/preload/index.d.ts`
  describes the bridge for TypeScript.
- **Renderer** renders React 19 with a `HashRouter` so deep links work in Electron's `file://`
  context. Pages are loaded lazily. The locale bootstrap loads the saved language (default English)
  and the saved theme before the app shell renders.
- The built-in user guide is a lazy `/guide` route. Its English and Arabic content lives in the
  locale bundles, so the guide follows the active interface language.
- The app is desktop-only. The `BrowserWindow` minimum is 1024 × 640, and the interface has no
  phone-width layouts, mobile viewport metadata or responsive column-hiding.

## Data layer

- SQLite is provided by `better-sqlite3` in the main process. The database is
  `app.getPath('userData')/subtally.db` with WAL mode and foreign keys on.
- `src/main/migrations.ts` is the single ordered migration chain. `CURRENT_SCHEMA_VERSION` is 23 for
  the 5.5 release; migrations are append-only. A pre-migration snapshot is written with
  `VACUUM INTO` (or a file copy) before a schema upgrade touches an existing database.
- The renderer's data access layer (`src/renderer/src/db/repo.ts`) calls a small set of generic
  queries through IPC (`db:select`, `db:execute`, `db:executeTransaction`, `db:transaction`), keeping
  SQL and domain logic close to the UI while the native handle stays in main.
- FTS5 trigram triggers keep `subscriptions_fts` in sync for title, notes, account label, login
  username, website and tags. The account holder is checked with `LIKE`; search falls back to
  `LIKE` for terms too short for trigram matching.
- `src/main/backup.ts` builds and restores full/partial JSON backups. Export version 10 includes
  attachments alongside accounts, payments, tags and audit rows. `backupCrypto.ts` wraps a
  backup in an AES-256-GCM envelope with scrypt key derivation. Both current and legacy
  `ishtarkati-encrypted-backup` envelopes are accepted on read.
- `autoBackup.ts` writes the latest snapshot after debounced data changes, keeps dated history, and
  enforces retention. `snapshots.ts` lists and restores the pre-migration and pre-restore copies.

## IPC surface

`registerCoreIpc` handles the framework-level channels: app state/language, clipboard, external URL
opening and the update check. Application channels cover database queries, backups, snapshots, PIN
management, diagnostics, notifications, PDF report export and opening attached receipts. The
bridge is the only way the renderer can reach the main process; it is typed in
`src/shared/types.ts` and `src/shared/backupIPC.ts`.

## Security boundaries

- Renderer: sandboxed, context-isolated, no Node integration.
- `shell.openExternal` only accepts `http:`, `https:` and `mailto:` URLs.
- PINs are stored as salted scrypt hashes; attempts are rate-limited.
- The update checker reads public GitHub Releases over HTTPS and degrades silently when offline.
- Update downloads are started by the user, limited to the selected release asset, streamed to
  disk, and verified against the release's SHA-256 sidecar before they are kept.
- No token or credential is baked into the app. The repository's GitHub token is not stored in the
  project; the app needs no token at runtime.

## Updates

`src/main/updates.ts` calls
`https://api.github.com/repos/balnaimi/Subtally/releases?per_page=30`, filters out drafts and
prereleases, picks the newest semantic version and selects the asset matching the running platform
(AppImage/DEB on Linux, EXE/MSI on Windows, DMG/ZIP on macOS) and architecture. Asset selection and
checksum parsing live in `src/main/updateAssets.ts`. A failure returns `hasUpdate: false` with a
network marker; the UI reports it quietly.

`src/main/updateDownload.ts` resolves the selected version again from the same public metadata
rather than trusting a URL from the renderer. It streams the asset to a `.part` file, hashes it
while writing, verifies the `.sha256` sidecar, and only then renames it into the Downloads folder.
Cancellation aborts the request and removes the partial file. The renderer store in
`src/renderer/src/lib/updateDownload.ts` shares progress and completion across the update dialog,
the update banner and Settings. Downloaded files are only opened when the user chooses **Open
update**; the app does not run or install updates automatically.

The release tag is `v<version>`. `.github/workflows/release.yml` builds the Linux and Windows
artifacts on tag push and publishes them through `softprops/action-gh-release`; the separate
`release-macos.yml` workflow builds the DMG and uploads it to the same release. A macOS job can sit
in the hosted-runner queue without holding back the main release.

## Localisation

- English source: `src/shared/locales/en.ts`; Arabic translation: `src/shared/locales/ar.ts`.
- Both bundles include renderer UI strings, main-process dialog strings and currency names.
- New installs seed `app_language = en`. A saved choice overrides it on every launch.
- `i18n.ts` initialises i18next with English; `LocaleBootstrap` applies the persisted language and
  sets `<html lang dir>`. All layouts use CSS logical properties.
- The public site uses the same pattern with `site/locales/ar.json` and `site/main.js`.

## Build and delivery

- `electron-vite` builds main, preload and renderer into `out/`. React pages are lazy-loaded; the
  renderer is minified with Vite 8's built-in Oxc minifier.
- `electron-builder.yml` defines AppImage, NSIS installers and DMG images, icon resources, ASAR
  settings and the unpacked native SQLite binary.
- GitHub Actions:
  - `ci.yml` — install, typecheck, lint, coverage tests and production build.
  - `release.yml` — build Linux and Windows packages on a `v*` tag and publish the GitHub Release.
  - `release-macos.yml` — build the macOS DMG in a separate workflow and attach it to that release
    when a hosted macOS runner is available, so macOS runner capacity never holds the release open.
  - `pages.yml` — deploy `site/` to GitHub Pages.
  - `codeql.yml` — scheduled and pull-request static analysis.
- Dependabot keeps npm and GitHub Actions dependencies current.

## Tests

- Vitest runs unit, integration and jsdom UI scenarios. `tests/harness/` builds the real schema in
  memory and supplies a `window.api` that operates on it.
- `tests/project-guards.test.ts` guards the visual identity, stylesheet helper coverage, the
  English-only rule, the top-bar shell and package metadata.
- `scripts/smoke-test.mjs` launches the packaged Linux build on a throwaway profile and verifies the
  database, indexes, FTS triggers and search mutation paths before a release publishes it.
