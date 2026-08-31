from fastapi import APIRouter, HTTPException, Response
from fastapi.responses import FileResponse
from pathlib import Path
from typing import Dict, Any, List, Optional
from pydantic import BaseModel

from ..services.project_service import project_service
from ..services.image_service import image_service
from ..services.annotation_service import annotation_service

router = APIRouter(prefix="/images", tags=["Images"])

class CropRequest(BaseModel):
    x1: float
    y1: float
    x2: float
    y2: float

class EnhanceRequest(BaseModel):
    mode: str = "auto"

def _find_image_in_project(image_id: str):
    if not project_service.current_project:
        raise HTTPException(status_code=400, detail="No active project opened.")
    
    images = project_service.current_project.get("images", [])
    for img in images:
        if img["id"] == image_id:
            return img
    raise HTTPException(status_code=404, detail=f"Image with id {image_id} not found in project.")

@router.get("")
def get_images():
    """List all images in the active project."""
    if not project_service.current_project:
        return []
    project_service.refresh_project_stats()
    return project_service.current_project.get("images", [])

@router.get("/{image_id}")
def get_image_detail(image_id: str):
    """Get metadata for a specific image."""
    return _find_image_in_project(image_id)

@router.get("/{image_id}/thumbnail")
def get_image_thumbnail(image_id: str):
    """Get fast cached JPEG thumbnail for sidebar."""
    img_info = _find_image_in_project(image_id)
    img_path = Path(img_info["path"])
    
    if not img_path.exists():
        raise HTTPException(status_code=404, detail="Image file not found on disk.")
        
    thumb_bytes = image_service.get_thumbnail_bytes(img_path)
    return Response(content=thumb_bytes, media_type="image/jpeg")

@router.get("/{image_id}/raw")
def get_raw_image(image_id: str):
    """Serve full resolution raw image for canvas viewing."""
    img_info = _find_image_in_project(image_id)
    img_path = Path(img_info["path"])
    
    if not img_path.exists():
        raise HTTPException(status_code=404, detail="Image file not found on disk.")
        
    return FileResponse(path=str(img_path))

@router.post("/{image_id}/enhance")
def enhance_image_endpoint(image_id: str, payload: EnhanceRequest):
    """Enhance image using Computer Vision filters (CLAHE, unsharp mask, binarization, etc.)."""
    img_info = _find_image_in_project(image_id)
    img_path = Path(img_info["path"])
    proj_dir = project_service.current_project_dir

    try:
        mode_used = image_service.enhance_image(
            image_path=img_path,
            mode=payload.mode,
            project_dir=proj_dir
        )
        return {
            "success": True,
            "image_id": image_id,
            "mode": mode_used,
            "message": f"Image enhanced successfully using {mode_used} filter."
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Enhancement failed: {str(e)}")

@router.post("/{image_id}/crop")
def crop_image_endpoint(image_id: str, payload: CropRequest):
    """Crop image to rectangle and shift bounding box annotations."""
    img_info = _find_image_in_project(image_id)
    img_path = Path(img_info["path"])
    proj_dir = project_service.current_project_dir

    try:
        new_w, new_h = image_service.crop_image(
            image_path=img_path,
            x1=payload.x1,
            y1=payload.y1,
            x2=payload.x2,
            y2=payload.y2,
            project_dir=proj_dir
        )

        img_info["width"] = new_w
        img_info["height"] = new_h
        img_info["size_bytes"] = img_path.stat().st_size

        current_ann_data = annotation_service.load_annotations(proj_dir, image_id)
        current_anns = current_ann_data.get("annotations", [])
        
        adjusted_anns = annotation_service.adjust_annotations_for_crop(
            annotations=current_anns,
            crop_x1=payload.x1,
            crop_y1=payload.y1,
            crop_x2=payload.x2,
            crop_y2=payload.y2
        )

        saved_ann = annotation_service.save_annotations(
            project_dir=proj_dir,
            image_id=image_id,
            annotations=adjusted_anns,
            status=current_ann_data.get("status"),
            reviewed_classes=current_ann_data.get("reviewed_classes", []),
            img_w=new_w,
            img_h=new_h
        )

        project_service.refresh_project_stats()
        project_service.save_project_metadata()

        return {
            "success": True,
            "image_id": image_id,
            "width": new_w,
            "height": new_h,
            "annotations": saved_ann.get("annotations", []),
            "annotation_count": len(adjusted_anns)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Cropping failed: {str(e)}")

@router.post("/{image_id}/reset")
def reset_image_endpoint(image_id: str):
    """Restore original image from backup."""
    img_info = _find_image_in_project(image_id)
    img_path = Path(img_info["path"])
    proj_dir = project_service.current_project_dir

    if not proj_dir:
        raise HTTPException(status_code=400, detail="No active project.")

    try:
        orig_w, orig_h = image_service.restore_original(img_path, proj_dir)
        img_info["width"] = orig_w
        img_info["height"] = orig_h
        img_info["size_bytes"] = img_path.stat().st_size

        project_service.refresh_project_stats()
        project_service.save_project_metadata()

        return {
            "success": True,
            "image_id": image_id,
            "width": orig_w,
            "height": orig_h,
            "message": "Original image restored successfully."
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

class RotateRequest(BaseModel):
    angle: int = 90  # 90, 180, 270

@router.post("/{image_id}/rotate")
def rotate_image_endpoint(image_id: str, payload: RotateRequest):
    """Rotate image clockwise by 90, 180, or 270 degrees and update bounding box annotations."""
    img_info = _find_image_in_project(image_id)
    img_path = Path(img_info["path"])
    proj_dir = project_service.current_project_dir

    if not proj_dir:
        raise HTTPException(status_code=400, detail="No active project.")

    orig_w = img_info["width"]
    orig_h = img_info["height"]

    try:
        new_w, new_h = image_service.rotate_image(
            image_path=img_path,
            angle=payload.angle,
            project_dir=proj_dir
        )

        img_info["width"] = new_w
        img_info["height"] = new_h
        img_info["size_bytes"] = img_path.stat().st_size

        current_ann_data = annotation_service.load_annotations(proj_dir, image_id)
        current_anns = current_ann_data.get("annotations", [])
        
        rotated_anns = annotation_service.rotate_annotations(
            annotations=current_anns,
            angle=payload.angle,
            orig_w=orig_w,
            orig_h=orig_h
        )

        saved_ann = annotation_service.save_annotations(
            project_dir=proj_dir,
            image_id=image_id,
            annotations=rotated_anns,
            status=current_ann_data.get("status"),
            reviewed_classes=current_ann_data.get("reviewed_classes", []),
            img_w=new_w,
            img_h=new_h
        )

        project_service.refresh_project_stats()
        project_service.save_project_metadata()

        return {
            "success": True,
            "image_id": image_id,
            "width": new_w,
            "height": new_h,
            "angle": payload.angle,
            "annotations": saved_ann.get("annotations", []),
            "annotation_count": len(rotated_anns)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Rotation failed: {str(e)}")

@router.delete("/{image_id}")
def delete_image_endpoint(image_id: str):
    """Delete an image from the project and remove its annotations."""
    success = project_service.delete_image_from_project(image_id)
    if not success:
        raise HTTPException(status_code=404, detail="Image not found in active project.")
    return {
        "success": True,
        "image_id": image_id,
        "message": "Image deleted from project successfully."
    }

