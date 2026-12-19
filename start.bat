@echo off
cd /d "%~dp0"
echo Installing Python packages (first run only takes a minute)...
python -m pip install -q -r requirements.txt
echo.
echo Starting the app. Open http://localhost:8000 in your browser. Press Ctrl+C to stop.
start "" http://localhost:8000
python backend\server.py
pause
