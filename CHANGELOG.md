# Changelog

All notable changes to **Subtally** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project follows [Semantic Versioning](https://semver.org/).

Release notes for a tag are extracted from the matching section of this file by
`.github/workflows/release.yml`, which builds the desktop artifacts and attaches them to the
GitHub release.

## Versioning policy

- **Major** (`X.0.0`) — a relaunch or a breaking change: storage format, IPC API, or behaviour that
  requires user action.
- **Minor** (`X.Y.0`) — new features or notable improvements.
- **Patch** (`X.Y.Z`) — bug fixes, small UI tweaks and documentation.

## [Unreleased]

## [5.7.1] - 2026-12-26

### Changed

- **Desktop-only interface.** Removed the phone-width breakpoints, mobile viewport/touch metadata
  and responsive column-hiding from the app. The account table now always shows its full desktop
  columns, and the minimum BrowserWindow size is 1024 × 640. Breakpoints for supported desktop
  window widths remain; there are no phone layouts.
- The README, architecture notes, design notes and built-in guide now state that Subtally is a
  desktop-only app for Linux, Windows and macOS. The public landing page remains a responsive
  website.
- Added guard tests that keep mobile metadata, phone breakpoints, responsive column-hiding and
  mobile packaging out of the desktop app.

## [5.7.0] - 2026-12-25

### Added

- **In-app update downloads.** When a newer release exists, **Download update** now downloads the
  matching Linux AppImage, Windows Setup or macOS DMG inside Subtally with progress, cancellation
  and a remaining-bytes readout. The app streams the file to a `.part` path, verifies it against
  the release's published SHA-256 sidecar, and only then moves it into your Downloads folder (or an
  app-managed update folder when Downloads is unavailable). After verification you can open the
  installer/DMG/AppImage or reveal it in its folder.
- **Shared update state.** The update dialog, top banner and Settings all use the same download
  state, so progress and completion remain visible wherever you start or reopen the update.
- **Guide and privacy documentation.** The built-in user guide has a new Updates section, and the
  README, privacy page, architecture notes and landing page now describe the user-started download
  flow.

### Changed

- The update banner, dialog and Settings no longer send you to the release page for a normal
  update. **Open download page** remains as a fallback for platforms without a matching asset.
- Downloads are verified and never installed silently; installation only begins when you open the
  downloaded file.
- The update dialog now takes the running version from the main process instead of a build-time
  fallback, so it cannot show a stale version after an upgrade.
- Release notes in the update dialog now strip inline Markdown markers, and English notes are
  left-aligned inside the Arabic interface.

## [5.6.0] - 2026-12-25

### Added

- **A built-in user guide.** A new Guide page covers getting started, the Home dashboard, accounts
  and subscriptions, payments and receipts, account review, password-manager import, bank-statement
  scanning, insights and reports, Trash, backups, privacy, settings and shortcuts. It follows the
  selected interface language and is available in English and Arabic.
- **Guide entry points.** Use the question-mark button in the top bar, press **F1** from any screen,
  or open it from the command palette. The keyboard shortcuts dialog also lists F1 and links to the
  guide, and Settings shows the same shortcut.

### Changed

- The keyboard shortcuts dialog now calls `?` "Show keyboard shortcuts" and includes the F1 guide
  shortcut.

## [5.5.1] - 2026-12-23

### Changed

- **GPL-3.0-or-later.** Subtally is now licensed under the GNU General Public License, version 3 or
  later. The canonical GPLv3 text is in LICENSE, the program notice is in NOTICE, and package
  metadata, README, website, contributing guide and the app's About dialog state the new license.

## [5.5.0] - 2026-12-19

### Added

- **Receipts and attachments.** Any account can carry PNG, JPEG, WebP or PDF receipts up to 10 MB
  each. The detail page lists attachments with name, size and date, opens them in the system
  viewer, and removes them with confirmation. File bytes live in the local database, so trash
  snapshots restore them with the account and a merge moves them to the surviving account.
- **Attachments in backups.** Backup export version 10 carries attachment bytes. Older v9 backups
  still import; merge imports place receipts with the account they belong to. Encrypted backups
  encrypt the receipts too.
- **Temporary preview files.** Opening an attachment writes a copy to a temporary folder for the
  system viewer; the app clears that folder on startup.

## [5.4.0] - 2026-12-19

### Added

- **A restorable trash.** Deleting an account now moves it — with its payments and audit history
  — to a Trash tab. Entries stay for 30 days, can be restored, permanently removed, or emptied
  together; the undo toast still works immediately. Restoring refuses to overwrite a record that
  already uses the same ID.
- **Trash in the command palette.** Jump straight to recently deleted accounts from the quick
  switcher.
- **Full restore clears the trash.** Replacing the database from a backup empties saved account
  copies so old snapshots cannot be mistaken for the restored data.

## [5.3.0] - 2026-12-19

### Added

- **Bank and card statement scan.** In Settings → Backup & export, load a statement CSV with
  date, description and amount (or debit) columns. Subtally ignores credits, groups repeating
  merchants with consistent amounts, classifies the rhythm from weekly to yearly, and flags
  possible matches among active accounts. A result can open the matched account or start the
  new-account form with the merchant prefilled. Statement transactions are never stored and the
  file stays on the device.
- **Year in review.** A new Insights tab summarizes one calendar year: total paid, payments and
  accounts paid, the highest month, top accounts, month-by-month totals and recorded price changes.
- **PDF reports.** The year-in-review report can be saved as a PDF through the native save dialog.
  Print styles keep the app chrome out of the exported file.

## [5.2.0] - 2026-12-19

### Added

- **A general account holder.** Every account can carry an optional free-form holder name — you, a
  family member, or a friend — with a filter on the accounts list and a per-holder spending breakdown
  in Insights.
- **Password-manager import.** Import CSV exports from Chrome/Edge, Firefox, Bitwarden, 1Password,
  KeePassXC, or a generic CSV. The preview highlights duplicates before importing, and password
  columns are ignored so only account metadata reaches Subtally. Files stay on the device.
- **Guided account review.** A new Review page walks through active accounts, free and paid. Keep an
  account, pause it, cancel its subscription, or delete it; cancel and delete ask for confirmation, and
  the page remembers when an account was last reviewed. The session ends with a summary that includes the
  monthly recurring cost paused or removed.
- **Trial-ending reminders.** Desktop reminders now include free trials ending within the chosen
  window, in addition to due payments. Snoozing now silences every reminder digest, including the
  weekly and monthly summaries.
- **Idle auto-lock.** When the app-lock PIN is enabled, the app can lock automatically after 1, 5,
  15, 30, or 60 minutes without mouse or keyboard activity. Open screens stay in memory until the PIN
  is entered.
- **Clipboard quick-add.** “Add from clipboard” reads a copied link, derives a readable site name,
  and opens the new-account form with the title and website prefilled.

### Changed

- The command palette searches account holders and includes Review and Import shortcuts.
- The Insights summary now breaks down this month's paid spending by account holder.

### Fixed

- Reminder snoozing now silences the renderer-side due-soon, weekly and monthly digests as well as
  the main-process due-today alert.

## [5.1.0] - 2026-12-18

### Added

- **The origin story.** The landing page now has a "Why Subtally exists" section, presented as a
  short story and an illustrated honest tally, available in English and Arabic. The same story is
  also in the README.

### Changed

- **Refreshed toolchain and dependencies.** Electron 45.8.2, electron-vite 6.0.0, Vite 8.4.4,
  React 19.3.1, TypeScript 6.0.3, better-sqlite3 13.2.0, i18next 27.2.15, react-i18next 18.0.3,
  jsdom 31.3.0, @testing-library/jest-dom 8.0.0, @types/node 26.6.12 and
  @types/better-sqlite3 9.6.0. The renderer is now minified with Vite 8's built-in Oxc minifier.
- **Node.js 26 LTS in CI.** CI and the release workflows use Node.js 26, and the development
  toolchain supports Node.js 22.22+, 24.15+, or 26+.
- **Dependabot policy.** Electron-family major upgrades are no longer ignored. TypeScript major
  upgrades remain paused until typescript-eslint supports the TypeScript 7 compiler API.

## [5.0.0] - 2026-12-16

### Added

- **A new identity.** The app is now **Subtally**, with a new transparent-background icon (four
  tally bars crossed by an acid-lime slash) and an SVG source at `build/icon.svg`. The generator
  emits PNG, ICO and ICNS assets, including the 16–1024 px Linux icon set.
- **The Tally design system.** A full visual relaunch: cool-paper and ink surfaces, electric cobalt
  for actions, acid lime for accents, Sora display type, Manrope UI type and IBM Plex Sans Arabic
  for the Arabic locale. Light and dark themes were rebuilt from new tokens.
- **A top command bar.** Navigation, search, quick-add, the theme switch and the language switch now
  live in a responsive top bar; the fixed sidebar is gone. The shell also adds a high-contrast active
  navigation pill and a compact footer status line.
- **Redesigned screens.** New Home hero panel and metric cards, a split-screen onboarding flow, a
  branded loading screen and lock screen, refreshed tables, forms, dialogs, toasts and empty states.
- **English-first interface.** New installations open in English and Arabic is available from the top
  bar. The onboarding flow no longer asks for a language before showing the welcome screen.
- **GitHub-native delivery.** GitHub Actions now provide CI, a cross-platform release pipeline
  (Linux AppImage, Windows NSIS, macOS DMG) and a GitHub Pages deployment.
- **Public landing page.** `site/` is an English-first landing page with a one-click Arabic switch,
  deployed to <https://balnaimi.github.io/Subtally/>.
- **GitHub repository features.** Issue and pull-request templates, discussions guidance, a code of
  conduct, a contributing guide, a security policy, Dependabot updates, CodeQL analysis and
  CODEOWNERS.
- **Project guards.** `tests/project-guards.test.ts` protects the Tally tokens, the top-bar shell,
  stylesheet coverage, the new font stack and the rule that Arabic exists only in the Arabic locale
  files.
- **Legacy profile import.** The first 5.0 launch copies an existing pre-rename profile
  (`ishtarkati.db` in the old app-data folder) into the new profile when no Subtally database exists.
  Old encrypted backup files still open with their original passphrase.
- Release checking now reads the GitHub Releases API and picks the asset that matches the running
  platform.

### Changed

- Version 5.0.0; package name `subtally`; app id `com.balnaimi.subtally`; author identity
  `balnaimi <bghub@balnaimi.com>`.
- Native database, backup and diagnostics filenames and prefixes now use `subtally` (for example
  `subtally.db`, `subtally-latest-<device>.json`, `subtally-backup-<device>-<stamp>.json`).
- The app window title, tray tooltip, diagnostics report header and repository links point to
  Subtally and its GitHub repository.
- Onboarding, loading and lock screens now share one visual language instead of the previous
  generic dialogs.
- New installs seed the app language to English; a saved Arabic preference still wins when present.
- The release script and workflow now target GitHub tags and attach the AppImage, installer and DMG
  as GitHub release assets.

### Removed

- The desktop-standard theme (warm gray, maroon and gold), the 236 px sidebar, the Tajawal/Inter font
  pairing and the screenshot-era sidebar footer controls.
- The Forgejo CI and release workflows, the Forgejo update endpoint and all Forgejo repository links.
- Arabic strings from English source files, tests and documentation. Arabic now lives only in
  `src/shared/locales/ar.ts` and `site/locales/ar.json` (enforced by a guard test).
- Hard-coded colours from components; every colour resolves through a token in `global.css`.

### Fixed

- The default language for the main-process UI strings is now English rather than Arabic.
- The top-bar language switch is the single source of truth for document direction and language,
  and it persists the choice in SQLite.

### Compatibility

- Existing account data is copied automatically on the first 5.0 launch when the old profile is
  present. The old folder is left untouched.
- Plain backups restore through the normal import dialog. Encrypted pre-5.0 backups are accepted by
  the new reader even though new envelopes use the `subtally-encrypted-backup` format tag.
