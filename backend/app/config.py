import os
from pathlib import Path
from typing import List
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    APP_NAME: str = "Universal YOLO Annotation Studio"
    APP_VERSION: str = "1.0.0"
    HOST: str = "127.0.0.1"
    PORT: int = 8000
    
    # Base paths
    BASE_DIR: Path = Path(__file__).resolve().parent.parent
    PROJECT_ROOT: Path = BASE_DIR.parent
    PROJECTS_DIR: Path = BASE_DIR / "projects"
    CACHE_DIR: Path = BASE_DIR / ".cache"
    MODELS_DIR: Path = BASE_DIR / "models"
    
    # Defaults
    DEFAULT_CLASSES_FILE: Path = PROJECT_ROOT / "classes.example.txt"
    DEFAULT_MODEL_PATH: Path = MODELS_DIR / "yolov8n.pt"
    
    # Image support
    SUPPORTED_EXTENSIONS: List[str] = [".jpg", ".jpeg", ".png", ".bmp", ".webp", ".tif", ".tiff"]
    
    # Strict validation setting
    STRICT_CLASS_VALIDATION: bool = True

    class Config:
        env_file = ".env"
        extra = "allow"

settings = Settings()

# Ensure directories exist
settings.PROJECTS_DIR.mkdir(parents=True, exist_ok=True)
settings.CACHE_DIR.mkdir(parents=True, exist_ok=True)
settings.MODELS_DIR.mkdir(parents=True, exist_ok=True)
