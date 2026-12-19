"""Vercel entry point: runs the same FastAPI app as backend/server.py.

On Vercel, the website (frontend/dist) is served as static files and every
/api/* request is sent here (see vercel.json). Locally, use backend/server.py.
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from server import app  # noqa: E402,F401
