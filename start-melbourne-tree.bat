@echo off
title Melbourne Summer Christmas Tree (localhost:8765)
echo Starting Melbourne Interactive 3D Christmas Tree on http://localhost:8765 ...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1" -Port 8765
pause
