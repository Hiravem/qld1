@echo off
chcp 65001 >nul
setlocal EnableExtensions

cd /d "%~dp0"

echo.
echo ============================================
echo  Smart Parking v2 — Khoi dong he thong
echo ============================================
echo.

where node >nul 2>&1
if errorlevel 1 (
    echo [X] Chua cai Node.js. Tai: https://nodejs.org/
    exit /b 1
)
for /f "delims=" %%v in ('node -v 2^>nul') do echo [OK] Node.js %%v

if not exist "node_modules\" (
    echo.
    echo [+] Cai dat dependencies...
    call npm install
    if errorlevel 1 (
        echo [X] npm install that bai.
        exit /b 1
    )
)

if not exist ".env" (
    echo.
    echo [!] Chua co .env — chay conf.bat hoac tao tu mau...
    if exist ".env.example" (
        copy /Y ".env.example" ".env" >nul
        echo [OK] Da tao .env tu .env.example
    ) else (
        echo [X] Thieu .env.example. Chay conf.bat
        exit /b 1
    )
)

if not exist "database\database.xlsx" (
    echo.
    echo [+] Tao database.xlsx...
    call npm run init-db
    if errorlevel 1 exit /b 1
)

echo.
echo --- Kiem tra ---
echo [i] DONG file database.xlsx trong Excel truoc khi chay!
echo [i] Mosquitto (tuy chon): ..\mosquitto\scripts\start-mosquitto.bat
echo.

for /f "tokens=2 delims==" %%a in ('findstr /B "PORT=" .env 2^>nul') do set "APP_PORT=%%a"
if not defined APP_PORT set "APP_PORT=3001"

echo ============================================
echo  Server : http://localhost:%APP_PORT%
echo  Web UI : http://localhost:%APP_PORT%/
echo  API    : http://localhost:%APP_PORT%/api/parking
echo  Excel  : database\database.xlsx
echo ============================================
echo.
echo Nhan CTRL+C de dung server.
echo.

call npm start
set EXIT_CODE=%ERRORLEVEL%
endlocal & exit /b %EXIT_CODE%
