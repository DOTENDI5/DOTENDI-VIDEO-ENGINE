@echo off
rem Lance l'editeur DOTENDI en mode rapide (production) sur http://127.0.0.1:3000/editor
rem Double-cliquer sur ce fichier. Fermer cette fenetre arrete l'editeur.
rem Utilise npm.cmd : fonctionne meme si PowerShell bloque les scripts (npm.ps1).
cd /d "%~dp0"
echo Preparation de l'editeur (1 a 2 minutes la premiere fois)...
call npm.cmd run build
if errorlevel 1 (
  echo.
  echo La preparation a echoue. Lisez le message ci-dessus.
  pause
  exit /b 1
)
start "" http://127.0.0.1:3000/editor
call npm.cmd run start -- -H 127.0.0.1 -p 3000
pause
