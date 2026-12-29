<div align="center">
  <img src="build/icon.svg" alt="Subtally icon — four tally bars with an acid-lime slash" width="104" height="104" />
  <h1>Subtally</h1>
  <p><strong>Subscriptions, tallied.</strong><br />
  A private, offline-first desktop tracker for subscriptions, renewals and payments.</p>
  <p>
    <a href="https://balnaimi.github.io/Subtally/">Website</a> ·
    <a href="https://github.com/balnaimi/Subtally/releases">Releases</a> ·
    <a href="https://github.com/balnaimi/Subtally/discussions">Discussions</a> ·
    <a href="https://github.com/balnaimi/Subtally/issues">Issues</a>
  </p>
  <p>
    <a href="https://github.com/balnaimi/Subtally/actions/workflows/ci.yml"><img src="https://github.com/balnaimi/Subtally/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
    <a href="https://github.com/balnaimi/Subtally/actions/workflows/pages.yml"><img src="https://github.com/balnaimi/Subtally/actions/workflows/pages.yml/badge.svg" alt="Pages" /></a>
    <a href="https://github.com/balnaimi/Subtally/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-GPL--3.0--or--later-2e49f5" alt="GPL-3.0-or-later" /></a>
  </p>
</div>

---

Subtally is a desktop app that keeps every subscription, trial, renewal and payment method in one
calm, private workspace. There is no account to create, no server to trust and no telemetry: your
data lives in a local SQLite database, and the only network requests the app makes are update
checks against GitHub Releases and update downloads you start yourself.

Subtally is a desktop-only application for Linux, Windows and macOS. There is no mobile app or
phone layout.

> **A personal project.** I built Subtally for myself and as a way to learn how to build software,
> not as a general product for everyone. It follows my own needs rather than a roadmap for other
> users, so it won't cover everyone's requirements. I share it publicly in case someone finds it
> useful, wants something similar, or wants to learn from it too.

The 5.0 release is a complete relaunch: a new name, a new transparent-background icon, the
**Tally** design system (cool paper, ink, electric cobalt and acid lime), and a top command bar
instead of the old sidebar. English is now the default language; Arabic ships as a full translation.

**Live landing page:** <https://balnaimi.github.io/Subtally/> — English by default, with a one-click
Arabic switch.

## Why Subtally exists

It starts with a sentence we all know: “That email is already registered.”

You try to sign up for something new, and the website tells you that past-you has been here before.
Past-you, unfortunately, kept no notes.

The surprising part is that most of those accounts never cost a thing. I would visit a forum to reply
to a thread, be asked to sign in, and only then discover an old account I had forgotten I ever made.
Games, AI tools, hosting, streaming — some paid, many free. I did not need a wallet tracker; I needed
a memory for every registration.

Then there are the paid ones. A free plan quietly turns into a paid subscription, each bill small
enough to ignore — a coffee here, a snack there. Sometimes I add a payment method to a family
member's account, and I want to remember that too. Individually, everything looked small. Together,
it added up.

So I built Subtally: one place to record every account, paid or free, what it costs — if anything —
how it is paid for and when it renews. Nothing complicated — just an honest tally.

Then I pointed it at my own life, and it got a little awkward. There were accounts I had forgotten.
There were services I paid for and barely opened. “It’s only a few riyals” turned out to be a monthly
collection I could have skipped.

Subtally began as an experiment. It helped me tidy up my own accounts, and it felt only fair to share
it. Maybe you’ll get the same useful surprise.

If it helps you the way it helped me, it has done its job. Happy tallying.

> See the illustrated tally on the [website version of the story](https://balnaimi.github.io/Subtally/#story).

## Highlights

- **Every account, free or paid** — forums, games, AI tools, hosting, and paid services, all in one
  searchable place.
- **Renewals without surprises** — due dates, billing cycles, trials, pause/resume, and a "needs
  attention" panel that tells you what to pay and when.
- **Password-manager import** — bring accounts in from Chrome, Edge, Firefox, Bitwarden, 1Password,
  KeePassXC, or a generic CSV. Duplicates are flagged, passwords are ignored, and the file stays on
  your device.
- **A review you can finish** — walk through active accounts, mark them as still in use, pause,
  cancel, or delete them, and see the monthly recurring cost you removed. Review dates are saved.
- **A trash with a memory** — deleted accounts, payments and audit history stay in a Trash tab for
  30 days, ready to restore from the app, while the undo toast remains available too.
- **Receipts that travel with the account** — attach images or PDFs up to 10 MB to any account and
  open them in the system viewer. Trash restores them, merges move them, and backups include them.
- **Statements that reveal forgotten charges** — scan a bank or card CSV for merchants that repeat
  on a regular schedule, see likely matches among your accounts, and jump to a prefilled add form.
  Statement transactions are not stored.
- **One place per person** — optional account-holder labels for yourself, family, or friends, with
  a list filter and a per-person spending breakdown.
- **Payments that stay linked** — wallets and cards, card-expiry warnings, payment history and
  automatic balance snapshots.
- **Spending that makes sense** — a twelve-month cash-flow forecast, a calendar of due dates,
  category budgets, price-change reports, dormant-account detection, duplicate-account checks and a
  year-in-review report you can save as PDF.
- **Quietly private** — offline by default, an optional app-lock PIN with brute-force protection
  and idle auto-lock, encrypted backups, and a diagnostics report that never includes account data.
- **Backup and restore on your terms** — manual or scheduled exports to a folder you choose,
  encrypted or plain, plus restorable migration snapshots.
- **A guide inside the app** — press F1 or the question-mark button for a full English and Arabic
  walkthrough of accounts, payments, reviews, statement scans, reports, backups and privacy.
- **Updates without the browser** — Subtally checks GitHub Releases automatically, downloads the
  right installer for this computer inside the app with progress and cancellation, verifies its
  SHA-256 checksum, and lets you open it when you are ready. Updates never install silently.
- **Fast where it matters** — FTS5 search, incremental list rendering, clipboard quick-add and a
  command palette (`Ctrl/Cmd + K`).
- **English first, Arabic included** — the interface opens in English; the top bar switches the
  whole app to Arabic, including a right-to-left layout.

## Download

Grab the latest installable from the [Releases](https://github.com/balnaimi/Subtally/releases) page:

| Platform | Artifact |
| --- | --- |
| Linux | `Subtally-<version>-linux-<arch>.AppImage` |
| Windows | `Subtally-Setup-<version>.exe` |
| macOS | `Subtally-<version>-mac-<arch>.dmg` |

The release pipeline builds these with GitHub Actions from a version tag such as `v5.7.1`; the macOS DMG is produced by a separate workflow so macOS runner availability never blocks the release. Installers are currently
unsigned: on macOS, right-click the app and choose **Open** the first time; on Linux, mark the
AppImage as executable:

```bash
chmod +x Subtally-*.AppImage
./Subtally-*.AppImage
```

The app checks for newer releases through the GitHub Releases API and never blocks on the network.
When an update is available, **Download update** fetches the matching installer, verifies its
published SHA-256 checksum and saves it to your Downloads folder. You can open it from the update
dialog, or reveal it in the folder and run it later. Failures can be ignored; the rest of the app
keeps working offline.

## Screenshots

| Home | My Accounts |
| --- | --- |
| ![Subtally home dashboard with sample renewals](docs/screenshots/home.png) | ![Subtally accounts list with due dates and payment status](docs/screenshots/accounts.png) |
| **Spending & Calendar** | **Onboarding** |
| ![Subtally insights with cash-flow forecast and category totals](docs/screenshots/insights.png) | ![Subtally onboarding with the split brand panel](docs/screenshots/onboarding.png) |

## Design

The redesign is a fresh system rather than a reskin:

- **Palette** — cool paper surfaces, ink text, electric cobalt for actions and acid lime for accents.
  Every colour is a token in `src/renderer/src/styles/global.css`, including a full dark theme.
- **Typography** — Sora for display, Manrope for interface text and IBM Plex Sans Arabic for the
  Arabic locale. All fonts are bundled; nothing is fetched from a CDN.
- **Shell** — a desktop top command bar with navigation pills, search, a quick-add button, a
  tri-state theme switch and the language switch. The old fixed sidebar is gone.
- **Icon** — four tally bars crossed by a lime slash on a transparent background. The source lives
  at [`build/icon.svg`](build/icon.svg); `npm run gen:icon` exports PNG, ICO and ICNS assets.
- **Home** — a dark hero panel, four metric cards and a two-column dashboard; every other page was
  restyled with the same surfaces, radii, focus rings and spacing.

Design notes live in [`docs/DESIGN.md`](docs/DESIGN.md).

## English first, Arabic when you want it

All source, comments, tests, documentation and commit messages are English. Arabic exists only in
the two translation files:

- [`src/shared/locales/ar.ts`](src/shared/locales/ar.ts) — the desktop app
- [`site/locales/ar.json`](site/locales/ar.json) — the GitHub Pages landing page

A guard test fails if Arabic characters appear anywhere else. New installs start in English; the
language switch in the top bar (or **Settings → Language**) persists the choice in SQLite.

## Development

Requirements: Node.js 22.22.2+, 24.15.0+, or 26.0.0+ (Node.js 26 LTS recommended), npm, and a platform toolchain for the native SQLite module.

```bash
npm install          # installs dependencies and rebuilds better-sqlite3 for Electron
npm run dev          # run the Electron app in development
npm run build        # compile main, preload and renderer bundles
npm test             # run the Vitest suite
npm run test:coverage
npm run typecheck
npm run lint
npm run gen:icon     # rebuild build/icon.* and the renderer icon from build/icon.svg
```

Packaging:

```bash
npm run package:linux   # AppImage in release/
npm run package:win     # NSIS installer (run on Windows)
npm run package:mac     # DMG (run on macOS)
```

`better-sqlite3` is a native module: `postinstall` rebuilds it for Electron, while `pretest` and
`posttest` switch it to Node for the test run and back again. CI and the release workflow use Node 26.

### Tests and guards

`tests/harness/` boots the real SQLite schema in memory and installs a `window.api` backed by it, so
UI scenarios click real buttons and assert database state. `tests/project-guards.test.ts` protects the
new visual identity, stylesheet coverage, the English-only rule, the top-bar shell and the package
metadata. `scripts/gen-css.mjs` regenerates the numeric helper block; run it after adding a helper
class.

## Project layout

```
.github/       GitHub Actions, issue/PR templates, Dependabot and CODEOWNERS
build/         icon.svg plus generated PNG/ICO/ICNS icons
docs/          design, architecture and privacy notes
site/          static landing page deployed to GitHub Pages
src/
├── main/      Electron main process (SQLite, backups, tray, IPC)
├── preload/   contextBridge API exposed as window.api
├── shared/    types, locales and constants shared by both processes
└── renderer/  React UI (pages, components, hooks, lib, db, styles/global.css)
tests/         Vitest scenarios and project guards
scripts/       icon generation, stylesheet helpers, release and smoke checks
```

## Privacy and local data

The database lives at `app.getPath('userData')/subtally.db` (SQLite with WAL). Removing the app does
not delete your data. Automatic and manual backups are written only to the folder you choose; backups
can be encrypted with your app-lock PIN. No analytics, crash reporting, accounts or cloud sync are
included. See [`docs/PRIVACY.md`](docs/PRIVACY.md).

## Contributing

Contributions are welcome — bug reports, translations, design feedback and pull requests. Start with
[`CONTRIBUTING.md`](CONTRIBUTING.md) and the issue templates. For anything security-related, follow
[`SECURITY.md`](SECURITY.md) instead of opening a public issue. By participating you agree to the
[Code of Conduct](CODE_OF_CONDUCT.md).

## License

Subtally is free software licensed under the [GNU General Public License, version 3 or later](LICENSE)
(GPL-3.0-or-later). You may use, study, share, and modify it; redistributed versions must keep the
same freedoms and make the corresponding source available. See [`LICENSE`](LICENSE) for the full
license text and [`NOTICE`](NOTICE) for the program notice.
