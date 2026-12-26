# AGENTS.md

Instructions for automated contributors working on **Subtally**.

## What this project is

Subtally is an offline-first desktop tracker for subscriptions, renewals and payments.
It is an Electron 45 + electron-vite 6 + React 19 + TypeScript 6.0 application. The UI has its
own **Tally** design system — do not reintroduce the old sidebar, warm-gray/maroon palette, or any
other pre-5.0 visual language. The public landing page in `site/` is deployed to GitHub Pages.

## Product rules

- **English first.** New installs open in English. Language choice is persisted and switchable from
  the top bar or Settings.
- **Desktop only.** Subtally is an Electron desktop app for Linux, Windows and macOS. Do not add
  mobile or phone layouts, touch-first flows or mobile packaging. Keep the interface and minimum
  window size designed for desktop use.
- **English-only source.** Code, comments, tests, documentation, commit messages and release notes
  are English. Arabic lives only in `src/shared/locales/ar.ts` and `site/locales/ar.json`. A guard
  test enforces this.
- **Offline-first.** Fonts and all UI assets are bundled. Never add a CDN or a runtime network call
  except the GitHub Releases update check and a user-started update download. The check must
  degrade silently; downloaded updates must be checksum-verified.
- **Offline data.** All account data stays in the local SQLite database and user-chosen backup
  folders. No telemetry, cloud account or remote storage.
- **Privacy-sensitive.** Backups can be encrypted with the app-lock PIN. Never log, print or include
  account data in diagnostics, tests or error messages.
- **No emoji in the interface.** Use the fixed-size stroke icons in
  `src/renderer/src/icons.tsx`; add new glyphs there rather than inline SVGs.
- **Fixed stack.** Electron 45, electron-vite 6, React 19, TypeScript 6.0, Vitest, CSS variables only
  (no Tailwind, no CSS-in-JS, no component colour literals).

## Design system (Tally)

- Tokens live at the top of `src/renderer/src/styles/global.css`. Components must never hard-code a
  hex colour; add or reuse a token.
- Core palette: ink text, cool-paper surfaces, electric cobalt actions (`--primary`) and acid lime
  accents (`--accent`). Light and dark themes share the same semantic tokens.
- Type: Sora for display, Manrope for UI, IBM Plex Sans Arabic for Arabic. Do not remove the bundled
  font imports in `src/renderer/src/main.tsx`.
- Shell: a desktop top command bar (`.topbar`) with navigation pills and a language switch. The
  old `.sidebar` shell is intentionally gone.
- The app icon is a transparent-background tally mark. Edit `build/icon.svg`, then run
  `npm run gen:icon`; never edit generated PNG/ICO/ICNS files by hand.
- Catch-all spacing/size helpers are generated. After adding a helper class run
  `node scripts/gen-css.mjs`; `tests/project-guards.test.ts` fails if the block drifts.

## Engineering rules

- **Version** lives in `package.json`. Update `CHANGELOG.md` for every release.
- **Secrets never enter the repository.** `.cache/`, `.env*`, keys and build output are ignored. The
  repository is public: treat every commit as world-readable. Never commit an access token, even in
  a temporary file. `.cache/github-token` is intentionally untracked.
- **Commit identity** is `balnaimi <bghub@balnaimi.com>`.
- **GitHub is the release platform.** Pushing a `v*` tag triggers
  `.github/workflows/release.yml`; the Pages workflow deploys `site/`; CI runs lint, type checks,
  tests and a production build.
- **Native module.** `better-sqlite3` is rebuilt for Electron by `postinstall`. `pretest` rebuilds
  for Node and `posttest` switches back. Keep those scripts working.
- **Schema changes** require a migration and version bump in `src/main/migrations.ts`; never edit an
  already-shipped migration.

## Verify before opening a pull request

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

The Pages site is plain static files; preview it with any static file server rooted at `site/`.
