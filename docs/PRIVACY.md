# Privacy and local data

Subtally is designed so that using it does not require trusting a server. This page describes,
plainly, what the app touches.

## What is stored locally

All of the following is kept in a SQLite database on your device:

- Subscription/account names, notes, website URLs, categories and tags.
- Billing model, interval, start/next-due dates, trial dates and cancellation/pause state.
- Account holder labels, login emails/usernames/phone numbers, recovery contacts and last-review
  dates.
- Amounts, currency codes, optional FX snapshots and payment events.
- Payment methods: wallet services and account text, card brand/last four digits/expiry and
  description. Full card numbers are never requested by the app.
- Receipts and invoices attached to accounts, including their original file names and bytes.
- Settings: primary currency, language, theme, budget, reminders, backup configuration, device label
  and PIN status, including the optional idle auto-lock window. The PIN itself is stored only as a
  salted scrypt hash; attempts are rate-limited.

The database lives at `app.getPath('userData')/subtally.db` (SQLite with WAL). On Linux this is
typically `~/.config/Subtally/subtally.db`; on Windows `%APPDATA%\Subtally\subtally.db`; on macOS
`~/Library/Application Support/Subtally/subtally.db`. The exact path is shown in the in-app
diagnostics report and the fatal-startup dialog.

On the first 5.0 launch, if the new database is absent and a pre-rename profile database exists in
the old app-data folder, that database and its SQLite sidecars are copied into the new profile once.
The old files are left in place and are never modified by the copy.

## Network activity

The app is offline-first. Its only network requests are update checks and an update download you
explicitly start:

- `GET https://api.github.com/repos/balnaimi/Subtally/releases?per_page=30`
  with no authentication, no query parameters carrying account data and no cookies.
- Release notes, asset links and SHA-256 sidecars come from the public GitHub release.
- When you choose **Download update**, the app downloads the matching installer, DMG or AppImage
  and its `.sha256` sidecar from GitHub over HTTPS, verifies the checksum, and saves the file to
  your Downloads folder (or the app's update folder when Downloads is unavailable). Partial files
  are deleted on failure or cancellation.
- Opening a release/source link uses your default browser. The app never downloads or runs an
  update without your action, and it never installs one silently.
- The app degrades silently when the check fails and keeps working offline.

The GitHub pages website loads its fonts and scripts from the same GitHub Pages origin. There are no
analytics scripts, advertising pixels, third-party embeds or external font CDNs. The public site
links to GitHub (for source, releases, discussions and issues) — following a link leaves the site.

## Backups

- Backups are written only to a folder you choose in Settings.
- Automatic backups keep a latest file plus dated history according to your retention setting.
- Backups are readable JSON by default. You can enable AES-256-GCM encryption in Settings; the key
  is derived from the app-lock PIN you enter and the passphrase is held in memory only.
- The recovery passphrase is never stored. If you lose it, the encrypted file cannot be opened.
- Restoring a backup replaces or merges your local data as you choose, including attachment bytes
  when the backup contains them. Snapshots of the database before restores/migrations are kept
  under the app's user-data folder.

## Imports and clipboard

- Password-manager CSV files are read locally. Only the site name, URL, login username and notes
  are mapped into new accounts; password columns are discarded and never written to SQLite.
- Clipboard quick-add reads the system clipboard only when you press **Add from clipboard**. It
  never watches the clipboard in the background.
- Bank and card statement CSVs are processed in memory. Transactions are not stored; the scan only
  creates the on-screen list of repeating merchants and compares them with your local accounts.
- A year-in-review PDF is written only to the path you pick in the save dialog.
- Opening an attachment writes a temporary copy for the system viewer. The app clears this
  temporary folder the next time it starts.

## Diagnostics and logs

The in-app diagnostics report intentionally contains app/schema information, versions, counts,
permission states and configuration flags. It does **not** include subscription titles, notes,
amounts, account labels, login usernames, emails, card numbers or backup contents. Review it before
sharing.

The main process logs lifecycle and error messages to standard output in packaged builds. It avoids
printing account data in error paths; the code that formats diagnostics is tested with a fixture
that includes non-ASCII notes to make sure they never leak into the report.

## Sharing and deletion

- Deleted accounts are kept as restorable snapshots in the local database for 30 days. Trash
  entries are not included in backup exports; replacing from a backup clears them.
- Uninstalling the app does not delete your user-data folder. Remove it yourself if you want a full
  wipe, or use the danger zone in Settings.
- A backup you export is a file you control; store it privately, especially if unencrypted.
- No data is sent to the maintainer or any third party by the app itself.

## Contact

Questions about privacy can be opened in GitHub Discussions or emailed to **bghub@balnaimi.com**.
