@echo off
title FeasiPlant - Local Preview Server
echo Menyalakan server lokal FeasiPlant...
set "PATH=C:\Users\TAMA\.gemini\antigravity\scratch\tools\node-v26.14.0-win-x64;%PATH%"
cd /d "%~dp0"
start "" "http://localhost:3000"
npm run dev
pause
