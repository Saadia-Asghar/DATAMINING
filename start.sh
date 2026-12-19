#!/usr/bin/env bash
# Start the Career Success app on macOS / Linux.
cd "$(dirname "$0")"
echo "Installing Python packages (first run only takes a minute)..."
python3 -m pip install -q -r requirements.txt
echo
echo "Starting the app. Open http://localhost:8000 in your browser. Press Ctrl+C to stop."
python3 backend/server.py
