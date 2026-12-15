@echo off
title Alnaghy NICC - Server
cd /d "%~dp0"

echo ==========================================
echo   Alnaghy NICC - Construction Management
echo ==========================================
echo.

netstat -ano | findstr ":3000 " | findstr "LISTENING" >nul
if %errorlevel%==0 (
    echo Server is already running on http://localhost:3000
    start "" "http://localhost:3000"
    exit /b 0
)

echo Starting server on http://localhost:3000 ...
echo Keep this window open while using the system.
echo.
start "" cmd /c "timeout /t 4 /nobreak >nul && start http://localhost:3000"
npm run dev
pause
