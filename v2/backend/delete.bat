@echo off
chcp 65001 >nul
setlocal EnableExtensions

cd /d "%~dp0"

echo.
echo ============================================
echo  Smart Parking v2 — Xoa / Reset du lieu
echo ============================================
echo.
echo Hanh dong se thuc hien:
echo   1. Xoa file tam Excel (database.tmp.xlsx)
echo   2. Tao lai database.xlsx ve trang thai ban dau
echo      - users: 3 dong mau
echo      - parking_spaces: 9 o free
echo      - parking_sessions: trong
echo.
echo [!] DONG file database.xlsx trong Excel truoc khi tiep tuc!
echo.

set /p CONFIRM="Ban chac chan? (Y/N): "
if /i not "%CONFIRM%"=="Y" (
    echo Da huy.
    exit /b 0
)

where node >nul 2>&1
if errorlevel 1 (
    echo [X] Can cai Node.js de reset database.
    exit /b 1
)

if exist "database\database.tmp.xlsx" (
    del /F /Q "database\database.tmp.xlsx"
    echo [OK] Da xoa database.tmp.xlsx
)

if exist "database\database.xlsx" (
    del /F /Q "database\database.xlsx" 2>nul
    if exist "database\database.xlsx" (
        echo [X] Khong xoa duoc database.xlsx — hay DONG file trong Excel roi chay lai.
        exit /b 1
    )
    echo [OK] Da xoa database.xlsx cu
)

echo.
echo [+] Khoi tao lai database...
call npm run init-db
if errorlevel 1 (
    echo [X] init-db that bai.
    exit /b 1
)

echo.
echo [OK] Reset hoan tat: database\database.xlsx
echo.
pause
endlocal
