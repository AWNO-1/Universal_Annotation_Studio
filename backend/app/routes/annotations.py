from fastapi import APIRouter, HTTPException
from pathlib import Path
from typing import Dict, Any, List

from ..services.project_service import project_service
from ..services.annotation_service import annotation_service
from ..schemas import SaveAnnotationsRequest, ImageStatus

router = APIRouter(prefix="/annotations", tags=["Annotations"])

def _get_project_context():
    if not project_service.current_project or not project_service.current_project_dir:
        raise HTTPException(status_code=400, detail="No active project opened.")
    return project_service.current_project, project_service.current_project_dir

@router.get("/{image_id}")
def get_annotations(image_id: str):
    """Get all bounding box annotations for an image."""
    _, proj_dir = _get_project_context()
    return annotation_service.load_annotations(proj_dir, image_id)

@router.post("/{image_id}")
def save_annotations(image_id: str, payload: SaveAnnotationsRequest):
    """Save bounding box annotations for an image."""
    project, proj_dir = _get_project_context()
    
    img_item = next((i for i in project.get("images", []) if i["id"] == image_id), None)
    img_w = img_item["width"] if img_item else None
    img_h = img_item["height"] if img_item else None

    raw_anns = [ann.model_dump() for ann in payload.annotations]
    
    saved_data = annotation_service.save_annotations(
        project_dir=proj_dir,
        image_id=image_id,
        annotations=raw_anns,
        status=payload.status.value if payload.status else None,
        reviewed_classes=payload.reviewed_classes,
        img_w=img_w,
        img_h=img_h
    )

    project_service.refresh_project_stats()
    project_service.save_project_metadata()

    return saved_data

@router.post("/{image_id}/status")
def update_image_status(image_id: str, payload: Dict[str, Any]):
    """Update review status or reviewed classes for an image."""
    _, proj_dir = _get_project_context()
    current = annotation_service.load_annotations(proj_dir, image_id)
    
    status = payload.get("status", current.get("status"))
    reviewed_classes = payload.get("reviewed_classes", current.get("reviewed_classes", []))
    
    saved_data = annotation_service.save_annotations(
        project_dir=proj_dir,
        image_id=image_id,
        annotations=current.get("annotations", []),
        status=status,
        reviewed_classes=reviewed_classes
    )

    project_service.refresh_project_stats()
    project_service.save_project_metadata()
    return saved_data
