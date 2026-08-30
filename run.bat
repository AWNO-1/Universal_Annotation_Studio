@echo off
setlocal
title Universal YOLO Annotation Studio
color 0b

echo ======================================================================
echo           UNIVERSAL YOLO OCR ^& OBJECT ANNOTATION STUDIO
echo ======================================================================
echo.

echo [1/2] Checking Python environment...
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python is not installed or not in system PATH!
    echo Please install Python 3.9+ from https://www.python.org/
    pause
    exit /b 1
)

echo [2/2] Starting Studio Server on http://127.0.0.1:8000 ...
echo Mode: 100%% Local / Offline
echo.
echo Open your browser at: http://127.0.0.1:8000
echo.

start http://127.0.0.1:8000
python run.py

pause
