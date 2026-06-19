@echo off
chcp 65001 >nul
setlocal EnableExtensions

cd /d "%~dp0"

echo.
echo ============================================
echo  Smart Parking v2 — Mosquitto Setup
echo ============================================
echo.

set "MOSQ_EXE="
if exist "C:\Program Files\mosquitto\mosquitto.exe" set "MOSQ_EXE=C:\Program Files\mosquitto\mosquitto.exe"
if exist "C:\Program Files (x86)\mosquitto\mosquitto.exe" set "MOSQ_EXE=C:\Program Files (x86)\mosquitto\mosquitto.exe"

where mosquitto >nul 2>&1
if not errorlevel 1 for /f "delims=" %%i in ('where mosquitto 2^>nul') do set "MOSQ_EXE=%%i"

if not defined MOSQ_EXE (
    echo [!] Mosquitto chua duoc cai dat.
    echo.
    echo Cach 1 - winget:
    echo    winget install EclipseFoundation.Mosquitto
    echo.
    echo Cach 2 - tai thu cong:
    echo    https://mosquitto.org/download/
    echo.
    echo Sau khi cai, chay lai: scripts\start-mosquitto.bat
    exit /b 1
)

echo [OK] Mosquitto: %MOSQ_EXE%

cd /d "%~dp0\.."

if not exist "data" mkdir data
if not exist "log" mkdir log

echo [OK] Config: %cd%\mosquitto.conf ^(port 1883, websocket 9001^)
echo.
echo Khoi dong broker...
echo Nhan CTRL+C de dung.
echo.

"%MOSQ_EXE%" -c "%cd%\mosquitto.conf" -v

endlocal
