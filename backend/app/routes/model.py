from fastapi import APIRouter, HTTPException
from pathlib import Path
from typing import Dict, Any, List

from ..config import settings
from ..models import class_registry
from ..schemas import ModelValidationReport, SelectModelRequest, ModelStatusEnum
from ..services.inference_service import inference_service

router = APIRouter(prefix="/model", tags=["Model & Classes"])

@router.get("/status")
def get_model_status() -> Dict[str, Any]:
    """Get YOLO model and class registry status."""
    if inference_service.validation_report is None:
        if inference_service.model_path and inference_service.model_path.exists():
            inference_service.load_model(inference_service.model_path, inference_service.classes_file_path)
        else:
            return {
                "status": "NO_MODEL",
                "model_path": "",
                "classes_file_path": str(inference_service.classes_file_path or ""),
                "model_classes_count": 0,
                "registry_classes_count": class_registry.total_count,
                "is_blocked": False,
                "message": "Manual annotation mode (no model loaded).",
                "class_comparison": []
            }
            
    report = inference_service.validation_report
    return {
        "status": report.status.value,
        "model_path": report.model_path,
        "classes_file_path": report.classes_file_path,
        "model_classes_count": report.model_classes_count,
        "registry_classes_count": report.registry_classes_count,
        "is_blocked": report.is_blocked,
        "message": report.message,
        "class_comparison": report.class_comparison
    }

@router.post("/select")
def select_model(payload: SelectModelRequest):
    """Load and validate custom YOLO model weights and classes.txt."""
    model_path = Path(payload.model_path.strip(' "\''))
    classes_path = Path(payload.classes_file_path.strip(' "\'')) if payload.classes_file_path else None
    
    is_valid, report = inference_service.load_model(
        model_path=model_path,
        classes_file_path=classes_path
    )
    return report

@router.get("/classes")
def get_classes_registry():
    """Get active classes list."""
    return {
        "total_classes": class_registry.total_count,
        "classes": class_registry.current_classes
    }
