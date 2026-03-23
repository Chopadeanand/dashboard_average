@echo off
echo ========================================
echo   Dashboard Average - Starting Up
echo ========================================
echo.

REM Check if Python is available
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Python is not installed or not in PATH
    pause
    exit /b 1
)

REM Check if Node.js is available
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js is not installed or not in PATH
    pause
    exit /b 1
)

echo [1/3] Starting Flask API server...
start "Dashboard API" cmd /k "cd /d %~dp0api && python -m pip install -r requirements.txt >nul 2>&1 && python app.py"

timeout /t 3 /nobreak >nul

echo [2/3] Checking API server...
curl -s http://localhost:5000/health >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: API server failed to start
    pause
    exit /b 1
)
echo [2/3] API server is running on http://localhost:5000

echo [3/3] Starting React frontend...
start "Dashboard Frontend" cmd /k "cd /d %~dp0react && npm install >nul 2>&1 && npm run dev"

echo.
echo ========================================
echo   All services started!
echo ========================================
echo   - API Server:  http://localhost:5000
echo   - Frontend:   http://localhost:5173
echo.
echo Press any key to exit this window...
pause >nul
