@echo off
cd /d "%~dp0"
if not exist node_modules\.bin\vite.cmd (
  call npm.cmd ci
  if errorlevel 1 goto fail
)
call npm.cmd run dev -- --open
if errorlevel 1 goto fail
exit /b 0
:fail
echo Please install Node.js 24 or newer and retry.
pause
