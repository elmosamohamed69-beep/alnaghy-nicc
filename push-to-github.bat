@echo off
title Push ALNAGHY - NICC to GitHub
cd /d "%~dp0"
echo Pushing code to https://github.com/elmosamohamed69-beep/alnaghy-nicc.git ...
echo If a GitHub sign-in window opens, click "Sign in with your browser".
echo.
git push -u origin main
echo.
pause
