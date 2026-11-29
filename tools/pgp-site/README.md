# Dağ Döş PGP

A static site for encrypting and decrypting messages and files with OpenPGP, right in the browser. It works with Kleopatra and gpg in both directions, and it carries the look and the mountain scene of dagdosmusic.com.

## Publish on Netlify

1. Open https://app.netlify.com/drop while signed in.
2. Drag this whole folder (or unzip `dagdos-pgp-site-netlify.zip` and drag the `pgp-site` folder) onto the page.
3. Done. Netlify reads `netlify.toml` and `_headers` from the folder, which set the security policy. There is no build step.

To use your own address (for example `pgp.dagdosmusic.com.br`), go to *Domain management* on Netlify and add the subdomain.

## What it does

- **Keys**: generates an Ed25519/Curve25519 key pair (v4), or opens an existing secret key backup (from the Dağ Döş Signer, Kleopatra or gpg). Downloads the public key, the secret key backup and the revocation certificate.
- **Contacts**: imports other people's public keys (`.asc` file or pasted text).
- **Encrypt**: text becomes an armored `.asc` block; any file (.zip, .exe, .wav, .jpg…) becomes `name.ext.gpg`. For one or more keys, a password, or both. Optional signature as Dağ Döş.
- **Decrypt**: opens messages and `.gpg`/`.pgp`/`.asc` files made by Kleopatra/gpg or by this site, and checks the signature.

## Security

- All cryptography runs in the browser with OpenPGP.js 6.3.2 (unmodified). The policy in `_headers` sets `connect-src 'none'`: the page cannot send anything to any server.
- The secret key is stored only in this browser's storage, locked by your passphrase. Clearing the browser data removes it; keep the backup off the computer.
- Formats: SEIPD v1 + AES-256, the same as gpg 2.4 and Kleopatra.

## Files

| File | What it is |
|---|---|
| `index.html`, `style.css`, `app.js` | the site |
| `scene.js` | the mountain scene from dagdosmusic.com (snow, stars, ring, dwellers, wind) |
| `three.module.js`, `LICENSE-three.txt` | three.js 0.160.0, MIT |
| `openpgp.min.js`, `LICENSE-openpgpjs.txt` | OpenPGP.js 6.3.2, LGPL-3.0 |
| `fonts/`, `fonts.css` | Cinzel and Cormorant Garamond, SIL Open Font License 1.1 |
| `logo.webp`, `favicon.png` | Dağ Döş logo |
| `_headers`, `netlify.toml` | security headers for Netlify |

Everything is served from the site itself; no external CDN or font service is used.
