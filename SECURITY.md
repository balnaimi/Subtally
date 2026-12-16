# Security policy

## Supported versions

| Version | Supported |
| --- | --- |
| 5.x | Yes |
| 4.x and earlier | No — those builds predate the Subtally relaunch |

## Reporting a vulnerability

Please report security issues privately to **bghub@balnaimi.com**. Do not open a public issue.

Include as much of the following as you can:

- A clear description of the issue and its impact.
- Steps to reproduce it, or a proof of concept.
- The Subtally version, operating system and installation method.
- Any relevant configuration or logs, with personal data removed.

Please do not send backup files that contain real account data. If a proof of concept needs sample
data, generate a fresh profile with dummy subscriptions.

I aim to acknowledge reports within 72 hours and to agree on a disclosure timeline. Fixes are
prepared privately and published with a security advisory when appropriate.

## Scope

In scope:

- The Electron main process, preload bridge and renderer code in this repository.
- Local SQLite persistence, backup export and import, encrypted backups and PIN handling.
- The update check and release metadata handling.
- The static GitHub Pages site and its language switch.

Out of scope:

- Attacks that require an already-compromised local account with access to the user's files.
- The fact that unsigned Windows, macOS and Linux builds may show operating-system warnings.
- Vulnerabilities in third-party dependencies that are not reachable through Subtally; report those
  upstream and open a Dependabot alert if practical.
- Social engineering or physical access to an unlocked device.

## Security design notes

- The renderer is sandboxed with context isolation enabled and Node integration disabled.
- `window.api` is a narrow, typed surface exposed through the preload script. Arbitrary URLs are
  never handed to `shell.openExternal`; only `http`, `https` and `mailto` are accepted.
- The optional app-lock PIN is stored as a salted scrypt hash. A limiter slows repeated guesses. The
  PIN is not stored in plaintext and is never written to backups.
- Encrypted backups use scrypt key derivation and AES-256-GCM. The passphrase is held only in memory;
  losing it means the file cannot be recovered.
- The update check makes one read-only request to the public GitHub Releases API. No account data is
  sent.
- Automatic backups are written only to a folder the user chooses, and backup filenames are
  sanitised.

## Dependency updates

Dependabot opens grouped dependency pull requests weekly. GitHub Actions runs the test suite,
typecheck, lint and a production build on every pull request. CodeQL analyzes the TypeScript and
JavaScript sources on a schedule and on pull requests.
