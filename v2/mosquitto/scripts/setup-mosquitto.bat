@echo off
chcp 65001 >nul
setlocal EnableExtensions

cd /d "%~dp0"

echo Installing Mosquitto via winget...
winget install --id EclipseFoundation.Mosquitto -e --accept-source-agreements --accept-package-agreements

if errorlevel 1 (
    echo.
    echo [!] winget install that bai. Cai thu cong tai: https://mosquitto.org/download/
    exit /b 1
)

echo.
echo [OK] Da cai Mosquitto. Chay: scripts\start-mosquitto.bat
endlocal
