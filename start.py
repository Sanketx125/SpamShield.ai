"""
SpamShield — Startup Script
Run from project root: python start.py
"""
import subprocess
import sys
import os
import time
import webbrowser
import threading

def check_deps():
    """Install required packages if missing."""
    required = ['fastapi', 'uvicorn', 'python_multipart', 'pydantic']
    missing  = []
    for pkg in required:
        try:
            __import__(pkg)
        except ImportError:
            missing.append(pkg.replace('_', '-'))
    if missing:
        print(f"Installing missing packages: {', '.join(missing)}")
        subprocess.check_call([sys.executable, '-m', 'pip', 'install', '--quiet'] + missing + ['uvicorn[standard]'])

def open_browser():
    time.sleep(2.5)
    webbrowser.open('http://localhost:8000')

if __name__ == '__main__':
    check_deps()
    import uvicorn

    print("\n" + "=" * 50)
    print("  SpamShield - AI Spam Classifier")
    print("  Server: http://localhost:8000")
    print("  API Docs: http://localhost:8000/docs")
    print("=" * 50 + "\n")

    threading.Thread(target=open_browser, daemon=True).start()

    uvicorn.run(
        "backend.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
    )
