# Contributing to Subtally

Thanks for taking the time to improve Subtally. Bug reports, design feedback, translations and pull
requests are all welcome.

## Ground rules

- **English only in the repository.** Code, comments, tests, issues, pull requests, commits and
  documentation are English. Arabic lives only in `src/shared/locales/ar.ts` and
  `site/locales/ar.json`; a guard test enforces this.
- **English is the default UI language.** Arabic must remain selectable and persisted in settings.
- **Keep it local and private.** Do not add telemetry, analytics, remote storage, accounts or cloud
  dependencies. The only runtime network call allowed is the GitHub Releases update check.
- **Follow the Tally design system.** Use the CSS tokens in
  `src/renderer/src/styles/global.css`; components must not hard-code colours. The new top-bar
  shell replaces the old sidebar — do not reintroduce it.
- **No emoji in the app UI.** Use the stroke icons in `src/renderer/src/icons.tsx`.
- Be respectful. Everyone participating is expected to follow the
  [Code of Conduct](CODE_OF_CONDUCT.md).

## Set up

Requirements: Node.js 22.22.2+, 24.15.0+, or 26.0.0+ (Node.js 26 LTS recommended), npm, Python and a native build toolchain for `better-sqlite3`.

```bash
git clone https://github.com/balnaimi/Subtally.git
cd Subtally
npm install
npm run dev
```

`npm install` downloads Electron and rebuilds `better-sqlite3` for Electron. The test scripts rebuild
the native module for Node and then back for Electron. If a test run is interrupted, run
`npm run rebuild:native` before starting the app again.

## Useful commands

```bash
npm run dev             # run the Electron app
npm run build           # production bundles in out/
npm test                # Vitest suite
npm run test:coverage   # suite with coverage thresholds
npm run typecheck       # Node and renderer TypeScript projects
npm run lint            # ESLint
npm run format          # Prettier
npm run gen:icon        # rebuild icon assets from build/icon.svg
node scripts/gen-css.mjs  # refresh generated helper classes in global.css
npm run package:linux   # AppImage
npm run package:win     # Windows installer (run on Windows)
npm run package:mac     # macOS DMG (run on macOS)
```

## Making changes

### Interface work

1. Start from the tokens and component classes in `src/renderer/src/styles/global.css`.
2. Prefer logical CSS properties (`margin-inline`, `inset-inline`) so Arabic layout keeps working.
3. Add new stroke icons in `src/renderer/src/icons.tsx` instead of inline SVGs in components.
4. If you add a generated helper class such as `p-s18`, run `node scripts/gen-css.mjs`.
5. Add or update a scenario test when behaviour changes, and include a light and dark check where
   relevant.

### Translation work

- English strings wrap the message keys in `src/shared/locales/en.ts`; Arabic strings go in
  `src/shared/locales/ar.ts` with the same key shape.
- The landing page is English in `site/index.html`; its Arabic strings live in
  `site/locales/ar.json`. Every `data-i18n` key used by the page must exist in that file.
- Do not put Arabic sentences in component code, tests, workflows or documentation.
- Keep directionality in mind: the app and site both switch `dir` when the language changes.

### Data or schema work

- Add a new numbered migration in `src/main/migrations.ts`; never edit a migration that has shipped.
- Bump `CURRENT_SCHEMA_VERSION` and add or update tests in `src/main/migrations.test.ts`.
- Update import compatibility if a backup format changes.

## Tests

`npm test` runs the Vitest suite. UI scenarios use `tests/harness/`, which opens the real SQLite
schema in memory and backs `window.api` with it. Project-wide guards live in
`tests/project-guards.test.ts`.

If you touch CSS helper classes, run `node scripts/gen-css.mjs` first; the guard test fails when the
generated block is stale.

## Commit and pull request style

- Use short, imperative commit subjects, for example `fix: keep the due date after a paused renewal`.
- Reference the affected area in the description when useful.
- Fill in the pull request template and confirm typecheck, lint, tests and build pass.
- Keep unrelated refactors in separate pull requests.
- Do not commit secrets, access tokens, `.env` files, personal data or build output.

## Release process

Maintainers update `CHANGELOG.md`, bump `package.json`, commit with `chore(release): vX.Y.Z`, and
push a `vX.Y.Z` tag. `.github/workflows/release.yml` builds Linux, Windows and macOS packages and
publishes them as GitHub release assets. `.github/workflows/pages.yml` deploys `site/` to GitHub
Pages on every relevant push to `main`.

## Security

Please do not open a public issue for a vulnerability. Follow [SECURITY.md](SECURITY.md).

## License

By contributing, you agree that your contribution is licensed under the repository's
[GNU General Public License, version 3 or later](LICENSE) (GPL-3.0-or-later).
