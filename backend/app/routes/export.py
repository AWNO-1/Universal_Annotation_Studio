from fastapi import APIRouter, HTTPException
from pathlib import Path
from typing import Dict, Any, List

from ..services.project_service import project_service
from ..services.yolo_service import yolo_service
from ..schemas import ExportYoloRequest, ExportValidationResult

router = APIRouter(prefix="/export", tags=["Export"])

@router.post("/yolo")
def export_yolo_dataset(payload: ExportYoloRequest) -> ExportValidationResult:
    """Export project dataset in standard YOLO format (data.yaml, images, labels)."""
    if not project_service.current_project or not project_service.current_project_dir:
        raise HTTPException(status_code=400, detail="No active project opened.")

    images = project_service.current_project.get("images", [])
    proj_dir = project_service.current_project_dir

    result = yolo_service.export_dataset(
        project_dir=proj_dir,
        images=images,
        split_mode=payload.split_mode,
        train_ratio=payload.train_ratio or 0.8,
        val_ratio=payload.val_ratio or 0.1,
        test_ratio=payload.test_ratio or 0.1,
        only_reviewed=payload.only_reviewed or False,
        output_folder_name=payload.output_folder_name or "yolo_dataset"
    )

    return result
