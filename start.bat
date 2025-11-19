@echo off
echo ========================================
echo    D 1 Milhao - Discord Bot
echo ========================================
echo.

REM Check if node_modules exists
if not exist "node_modules" (
    echo Installing dependencies...
    call npm install
    echo.
)

REM Check if .env exists
if not exist ".env" (
    echo WARNING: .env file not found!
    echo Please copy .env.example to .env and fill in your values.
    echo.
    pause
    exit /b 1
)

REM Check if dist exists
if not exist "dist" (
    echo Building project...
    call npm run build
    echo.
)

echo Starting bot...
echo.
call npm start
