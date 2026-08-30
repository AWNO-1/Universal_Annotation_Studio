import sys
import subprocess
from pathlib import Path

root_dir = Path(__file__).resolve().parent
backend_dir = root_dir / "backend"

def main():
    print("=" * 70)
    print("       UNIVERSAL YOLO OCR & OBJECT ANNOTATION STUDIO")
    print("       (Offline Local Studio for Any Language / Dataset)")
    print("=" * 70)
    
    sys.path.insert(0, str(backend_dir))
    import uvicorn
    uvicorn.run("app.main:app", host="127.0.0.1", port=8003, reload=False, app_dir=str(backend_dir))

if __name__ == "__main__":
    main()
