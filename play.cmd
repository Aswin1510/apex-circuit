@echo off
setlocal
cd /d "%~dp0"

rem Optional port argument, default 5201.
set "PORT=%~1"
if "%PORT%"=="" set "PORT=5201"

rem Use the default install path when Node is not on PATH.
set "NODE_EXE=node"
if exist "%ProgramFiles%\nodejs\node.exe" set "NODE_EXE=%ProgramFiles%\nodejs\node.exe"

if not exist "dist\index.html" (
  echo Building Apex Circuit...
  "%NODE_EXE%" "node_modules\vite\bin\vite.js" build
  if errorlevel 1 goto :error
)

echo.
echo Apex Circuit is running at:
echo   http://localhost:%PORT%/
echo.
echo On the same Wi-Fi, other devices can use this PC's local IP address.
echo Press Ctrl+C or close this window to stop the server.
echo.

"%NODE_EXE%" "node_modules\vite\bin\vite.js" preview --port %PORT% --host 0.0.0.0
exit /b 0

:error
echo Build failed. Run "npm install" and try again.
pause
exit /b 1
