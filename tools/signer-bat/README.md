# Signer-DagDos.bat

The Dağ Döş Signer (sign texts and files, check signatures; OpenPGP, works with Kleopatra and gpg) packed into a single `.bat` for Windows.

Opening the `.bat` unpacks one HTML page to `%LOCALAPPDATA%\DagDosSigner\Signer-DagDos.html` with the PowerShell that ships with Windows, and opens it in the default browser. Nothing is installed and nothing goes over the network: the page carries OpenPGP.js 6.3.2 (LGPL-3.0, unmodified), the fonts (OFL) and the logo inside itself, and its CSP has `connect-src 'none'`. The key stays in that browser's storage, locked by the passphrase.

- `template.html`, `app.js`: the page.
- `build.py <outdir> [dagdos-public-key.asc]`: builds `Signer-DagDos.html` and `Signer-DagDos.bat` from these files plus `../pgp-site` (OpenPGP.js, fonts, logo). The optional key is built into the Verify tab as the official Dağ Döş key. The build is byte-for-byte reproducible.
- `inject.py <site index.html> <bat> <out> [public-key.asc] [bat.asc]`: adds the "The Seal" section to the dagdosmusic.com page, with the `.bat` stored inside the page, its SHA-256, and a local checker.
- CI: `.github/workflows/signer-bat.yml` rebuilds and compares the `.bat`, runs it on Windows from a folder with spaces, accents and an apostrophe, and checks the unpacked page.
