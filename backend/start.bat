@echo off
chcp 65001 >nul
setlocal EnableExtensions

cd /d "%~dp0"

echo.
echo Smart Parking System - Quick Start Guide
echo ===========================================
echo.

echo Checking prerequisites...
echo.

where node >nul 2>&1
if errorlevel 1 (
    echo [X] Node.js not installed. Please install Node.js first.
    exit /b 1
)
for /f "delims=" %%v in ('node -v 2^>nul') do echo [OK] Node.js: %%v

where mysql >nul 2>&1
if errorlevel 1 (
    echo [!] MySQL client not found. Make sure MySQL server is running.
)

if not exist "node_modules\" (
    echo.
    echo Installing backend dependencies...
    call npm install
    if errorlevel 1 (
        echo [X] npm install failed.
        exit /b 1
    )
)

if not exist ".env" (
    echo.
    echo [!] .env file not found. Creating from template...
    (
        echo PORT=3000
        echo NODE_ENV=development
        echo DB_HOST=localhost
        echo DB_USER=root
        echo DB_PASSWORD=
        echo DB_NAME=parking_db
        echo MQTT_BROKER=mqtt://mosquitto.local:1883
        echo API_BASE_URL=http://localhost:3000
        echo JWT_SECRET=parking-system-secret-key-2026
        echo HOURLY_RATE=50000
        echo MAX_SPACES=9
        echo GRACE_PERIOD_MINUTES=30
    ) > .env
    echo [OK] .env created. Please update with your database credentials.
)

echo.
echo Starting Backend Server...
echo ==========================================
echo Server will start on: http://localhost:3000
echo Frontend: http://localhost:3000/index.html
echo Database: parking_db
echo MQTT Broker: mqtt://mosquitto.local:1883
echo.
echo Make sure these are running before continuing:
echo    1. MySQL Server ^(port 3306^)
echo    2. Mosquitto MQTT Broker ^(port 1883, 9001^)
echo.
echo Press CTRL+C to stop the server
echo ==========================================
echo.

call npm run dev
set EXIT_CODE=%ERRORLEVEL%
endlocal & exit /b %EXIT_CODE%
