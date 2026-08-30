import mimetypes
import os
from pathlib import Path
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

# Ensure correct JavaScript MIME types on Windows
mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("text/css", ".css")

from .config import settings
from .routes import model, project, images, annotations, inference, export
from .services.inference_service import inference_service

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Universal Offline YOLO OCR and Object Annotation Studio"
)

# Enable CORS for local dev servers
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API Routers
app.include_router(model.router, prefix="/api")
app.include_router(project.router, prefix="/api")
app.include_router(images.router, prefix="/api")
app.include_router(annotations.router, prefix="/api")
app.include_router(inference.router, prefix="/api")
app.include_router(export.router, prefix="/api")

@app.get("/api/health")
def health_check():
    return {
        "status": "OK",
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "mode": "100% Offline / Local"
    }

# Mount frontend production build if available
frontend_dist = settings.PROJECT_ROOT / "frontend" / "dist"

if frontend_dist.exists() and (frontend_dist / "index.html").exists():
    app.mount("/assets", StaticFiles(directory=str(frontend_dist / "assets")), name="assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        file_path = frontend_dist / full_path
        if file_path.exists() and file_path.is_file():
            return FileResponse(file_path)
        return FileResponse(frontend_dist / "index.html")
else:
    @app.get("/")
    def index_fallback():
        return {
            "status": "Running",
            "message": "Universal Annotation Studio backend is running.",
            "docs": "/docs",
            "health": "/api/health"
        }
