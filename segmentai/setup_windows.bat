@echo off
echo ==========================================
echo    SegmentAI - Setup Script (Windows)
echo ==========================================
echo.

:: Check Python
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python not found! Download from https://python.org
    pause
    exit /b 1
)
echo [OK] Python found

:: Check Node
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js not found! Download from https://nodejs.org
    pause
    exit /b 1
)
echo [OK] Node.js found

echo.
echo --- Setting up Backend ---
cd backend
python -m venv venv
call venv\Scripts\activate
pip install -r requirements.txt
echo [OK] Backend dependencies installed

echo.
echo --- Setting up Frontend ---
cd ..\frontend
call npm install
echo [OK] Frontend dependencies installed

echo.
echo ==========================================
echo    Setup Complete!
echo ==========================================
echo.
echo To run the project:
echo   Terminal 1: cd backend ^& venv\Scripts\activate ^& uvicorn main:app --reload --port 8000
echo   Terminal 2: cd frontend ^& npm run dev
echo.
echo Then open: http://localhost:5173
echo.
pause
