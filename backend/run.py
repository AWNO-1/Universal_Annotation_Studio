import os
import sys
from pathlib import Path
import uvicorn

# Add backend directory to sys.path
backend_dir = Path(__file__).resolve().parent
sys.path.insert(0, str(backend_dir))

def main():
    print("=" * 70)
    print("       UNIVERSAL YOLO OCR & OBJECT ANNOTATION STUDIO")
    print("       (Offline Local Studio for Any Language / Dataset)")
    print("=" * 70)
    print("Starting Studio server on http://127.0.0.1:8000 ...")
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=False)

if __name__ == "__main__":
    main()
