# Dağ Döş Signer (Windows .exe)

A Windows program that signs any file or text with PGP (OpenPGP, Ed25519 key), readable by gpg, Kleopatra and GPG Suite. The secret key stays only on the user's computer (in `%APPDATA%\Dag Dos Signer`, locked by the passphrase).

- PGP core: `core.go`, with [ProtonMail/go-crypto](https://github.com/ProtonMail/go-crypto) (BSD-3).
- Window: `ui/index.html` inside WebView2 ([jchv/go-webview2](https://github.com/jchv/go-webview2), MIT). No CGO.
- Native file dialogs: `dialogos_windows.go`.

## Build (from any OS)

```
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -buildvcs=false -ldflags "-H windowsgui -s -w -buildid=" -o Signer-DagDos.exe .
```

The icon and manifest are in `rsrc_windows_amd64.syso`. To rebuild it: `go run github.com/tc-hib/go-winres@v0.3.3 make --in winres/winres.json --arch amd64`.

## Test

- Windows: `Signer-DagDos.exe --autoteste FOLDER` opens the window, clicks the buttons, fills the dialogs by itself and writes `FOLDER\resultado.json`. CI (`.github/workflows/assinador-pgp.yml`) does this and checks the signatures with gpg.
- Linux/Mac: `go run .` serves the same interface at `http://127.0.0.1:8765` (development mode, simulated dialogs).
