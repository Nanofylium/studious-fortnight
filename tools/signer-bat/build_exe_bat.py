"""Packs Signer-DagDos.exe into Signer-DagDos-exe.bat: opening the .bat writes the .exe next to it
(or to %LOCALAPPDATA%\\DagDosSigner if that folder is read-only), checks its SHA-256 and starts it.
usage: python3 build_exe_bat.py <Signer-DagDos.exe> <out.bat>"""
import base64, hashlib, sys
exe = open(sys.argv[1], 'rb').read()
sha = hashlib.sha256(exe).hexdigest().upper()
bat = r'''@echo off
rem Dag Dos Signer: opening this file turns it into Signer-DagDos.exe (sign and verify files with OpenPGP).
rem It writes the program next to this file, checks that its SHA-256 is __SHA__ and starts it.
rem Nothing is installed and nothing is downloaded. Everything below the PAYLOAD line is the program, in base64.
setlocal
set "SELF=%~f0"
set "DEST=%~dp0Signer-DagDos.exe"
copy /y nul "%~dp0.dagdos-write-test" >nul 2>&1 && del "%~dp0.dagdos-write-test" >nul 2>&1 || set "DEST=%LOCALAPPDATA%\DagDosSigner\Signer-DagDos.exe"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$t=[IO.File]::ReadAllText($env:SELF);$m='##'+'PAYLOAD'+'##';$i=$t.LastIndexOf($m);if($i -lt 0){exit 2};$b=[Convert]::FromBase64String(($t.Substring($i+$m.Length) -replace '[^A-Za-z0-9+/=]',''));$h=-join([Security.Cryptography.SHA256]::Create().ComputeHash($b)|ForEach-Object{$_.ToString('X2')});if($h -ne '__SHA__'){exit 3};$d=Split-Path $env:DEST;[IO.Directory]::CreateDirectory($d)|Out-Null;[IO.File]::WriteAllBytes($env:DEST,$b)"
if errorlevel 3 (
  echo This file is damaged: the program inside does not match its SHA-256. Download it again.
  pause
  exit /b 3
)
if errorlevel 1 (
  echo Could not create Signer-DagDos.exe. If Signer-DagDos.exe is already open, close it and try again.
  pause
  exit /b 1
)
if "%SIGNER_NO_OPEN%"=="1" exit /b 0
start "" "%DEST%"
exit /b 0
##PAYLOAD##
'''.replace('__SHA__', sha)
p = base64.b64encode(exe).decode()
bat += '\n'.join(p[i:i + 76] for i in range(0, len(p), 76)) + '\n'
out = bat.replace('\n', '\r\n').encode('ascii')
open(sys.argv[2], 'wb').write(out)
print('exe', sha.lower(), '| bat', len(out), hashlib.sha256(out).hexdigest())
