"""Builds Signer-DagDos.html (one self-contained page) and Signer-DagDos.bat (the page packed inside a .bat).
usage: python3 build.py <outdir> [dagdos-public-key.asc]"""
import base64, hashlib, os, sys
H = os.path.dirname(os.path.abspath(__file__))
SITE = os.environ.get('SIGNER_SITE') or os.path.join(H, '..', 'pgp-site')
out = sys.argv[1]
key = open(sys.argv[2]).read().strip() if len(sys.argv) > 2 else ''
assert '<' not in key

def b64(p): return base64.b64encode(open(p, 'rb').read()).decode()
L = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
E = "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
fonts = ["/* Cinzel and Cormorant Garamond: SIL Open Font License 1.1 */"]
for fam, f, w, s in [("Cinzel", "cinzel", 600, "normal"), ("Cormorant Garamond", "cormorant-garamond", 400, "normal"), ("Cormorant Garamond", "cormorant-garamond", 400, "italic")]:
    for sub, r in (("latin", L), ("latin-ext", E)):
        fonts.append(f"@font-face{{font-family:'{fam}';font-style:{s};font-weight:{w};font-display:swap;src:url(data:font/woff2;base64,{b64(os.path.join(SITE, 'fonts', f'{f}-{sub}-{w}-{s}.woff2'))}) format('woff2');unicode-range:{r}}}")
html = open(os.path.join(H, 'template.html'), encoding='utf-8').read()
lib = open(os.path.join(SITE, 'openpgp.min.js'), encoding='utf-8').read()
assert '</script' not in lib.lower()
lic = open(os.path.join(SITE, 'LICENSE-openpgpjs.txt'), encoding='utf-8').read().replace('--', '- -')
for a, b in [('/*FONTS*/', '\n'.join(fonts)), ('/*LOGO*/', b64(os.path.join(SITE, 'logo.webp'))), ('/*DAGDOSKEY*/', key),
             ('/*OPENPGP*/', lib), ('/*APP*/', open(os.path.join(H, 'app.js'), encoding='utf-8').read())]:
    assert html.count(a) == 1, a
    html = html.replace(a, b, 1)
html = html.replace('</html>', '<!-- OpenPGP.js license:\n' + lic + '\n-->\n</html>')
page = html.encode('utf-8')
open(os.path.join(out, 'Signer-DagDos.html'), 'wb').write(page)

bat = r'''@echo off
rem Dag Dos Signer: sign and verify files with OpenPGP (Kleopatra and gpg compatible).
rem This file only unpacks one HTML page to %LOCALAPPDATA%\DagDosSigner and opens it in your browser.
rem Nothing is installed and nothing is sent anywhere. Everything below the PAYLOAD line is that page, in base64.
setlocal
set "SELF=%~f0"
set "OUT=%LOCALAPPDATA%\DagDosSigner"
if not exist "%OUT%" mkdir "%OUT%"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$t=[IO.File]::ReadAllText($env:SELF);$m='##'+'PAYLOAD'+'##';$i=$t.LastIndexOf($m);if($i -lt 0){exit 2};$s=$t.Substring($i+$m.Length) -replace '[^A-Za-z0-9+/=]','';[IO.File]::WriteAllBytes((Join-Path $env:OUT 'Signer-DagDos.html'),[Convert]::FromBase64String($s))"
if errorlevel 1 (
  echo Could not unpack the Dag Dos Signer.
  pause
  exit /b 1
)
if "%SIGNER_NO_OPEN%"=="1" exit /b 0
start "" "%OUT%\Signer-DagDos.html"
exit /b 0
##PAYLOAD##
'''
p = base64.b64encode(page).decode()
bat += '\n'.join(p[i:i + 76] for i in range(0, len(p), 76)) + '\n'
bat = bat.replace('\r\n', '\n').replace('\n', '\r\n').encode('ascii')
open(os.path.join(out, 'Signer-DagDos.bat'), 'wb').write(bat)
print('html', len(page), hashlib.sha256(page).hexdigest())
print('bat ', len(bat), hashlib.sha256(bat).hexdigest())
