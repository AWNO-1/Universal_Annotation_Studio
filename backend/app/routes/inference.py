from fastapi import APIRouter, HTTPException
from pathlib import Path
from typing import Dict, Any, List, Optional

from ..services.project_service import project_service
from ..services.inference_service import inference_service
from ..services.annotation_service import annotation_service
from ..schemas import InferenceImageRequest, InferenceBatchRequest, ModelStatusEnum, ImageStatus

router = APIRouter(prefix="/inference", tags=["YOLO Inference"])

def _check_model_ready():
    if inference_service.model is None or inference_service.status != ModelStatusEnum.LOADED:
        raise HTTPException(
            status_code=400,
            detail="Cannot run inference: No valid YOLO model loaded. Please load a model in Settings."
        )

@router.post("/image/{image_id}")
def infer_single_image(image_id: str, payload: InferenceImageRequest):
    """Run YOLO pre-annotation on a single image."""
    _check_model_ready()
    
    if not project_service.current_project or not project_service.current_project_dir:
        raise HTTPException(status_code=400, detail="No active project.")

    images = project_service.current_project.get("images", [])
    target_img = next((img for img in images if img["id"] == image_id), None)

    if not target_img:
        raise HTTPException(status_code=404, detail="Image not found in project.")

    img_path = Path(target_img["path"])
    if not img_path.exists():
        raise HTTPException(status_code=404, detail="Image file missing on disk.")

    try:
        predictions = inference_service.predict_image(
            image_path=img_path,
            conf=payload.conf or 0.35,
            imgsz=payload.imgsz or 1024,
            max_det=payload.max_det or 3000,
            iou=payload.iou or 0.45,
            device=payload.device
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Inference failed: {str(e)}")

    proj_dir = project_service.current_project_dir
    annotation_service.save_raw_predictions(proj_dir, image_id, predictions)

    existing_data = annotation_service.load_annotations(proj_dir, image_id)
    existing_anns = existing_data.get("annotations", [])

    merged = annotation_service.merge_predictions_with_annotations(
        existing_annotations=existing_anns,
        new_predictions=predictions,
        preserve_human=payload.preserve_human
    )

    save_result = annotation_service.save_annotations(
        project_dir=proj_dir,
        image_id=image_id,
        annotations=merged,
        status=ImageStatus.PRE_ANNOTATED.value if not any(a["source"] in ["HUMAN", "EDITED"] for a in merged) else ImageStatus.IN_REVIEW.value,
        reviewed_classes=existing_data.get("reviewed_classes", []),
        img_w=target_img["width"],
        img_h=target_img["height"]
    )

    project_service.refresh_project_stats()
    project_service.save_project_metadata()

    return {
        "image_id": image_id,
        "predictions_count": len(predictions),
        "total_annotations_count": len(merged),
        "data": save_result
    }

@router.post("/batch")
def infer_batch_images(payload: InferenceBatchRequest):
    """Run YOLO pre-annotation over multiple or all unreviewed images in the project."""
    _check_model_ready()

    if not project_service.current_project or not project_service.current_project_dir:
        raise HTTPException(status_code=400, detail="No active project.")

    images = project_service.current_project.get("images", [])
    proj_dir = project_service.current_project_dir

    processed_count = 0
    total_detections = 0
    results_summary = []

    target_ids = set(payload.image_ids) if payload.image_ids else None

    for img in images:
        img_id = img["id"]
        if target_ids and img_id not in target_ids:
            continue

        ann_data = annotation_service.load_annotations(proj_dir, img_id)
        if payload.skip_reviewed and ann_data.get("status") == ImageStatus.REVIEWED.value:
            continue

        img_path = Path(img["path"])
        if not img_path.exists():
            continue

        try:
            preds = inference_service.predict_image(
                image_path=img_path,
                conf=payload.conf or 0.35,
                imgsz=payload.imgsz or 1024,
                max_det=payload.max_det or 3000,
                iou=payload.iou or 0.45,
                device=payload.device
            )
            
            annotation_service.save_raw_predictions(proj_dir, img_id, preds)

            existing_anns = ann_data.get("annotations", [])
            merged = annotation_service.merge_predictions_with_annotations(
                existing_annotations=existing_anns,
                new_predictions=preds,
                preserve_human=True
            )

            annotation_service.save_annotations(
                project_dir=proj_dir,
                image_id=img_id,
                annotations=merged,
                status=ImageStatus.PRE_ANNOTATED.value if not any(a["source"] in ["HUMAN", "EDITED"] for a in merged) else ImageStatus.IN_REVIEW.value,
                reviewed_classes=ann_data.get("reviewed_classes", []),
                img_w=img["width"],
                img_h=img["height"]
            )

            processed_count += 1
            total_detections += len(preds)
            results_summary.append({
                "image_id": img_id,
                "filename": img["filename"],
                "detections": len(preds)
            })
        except Exception as e:
            print(f"Failed inference on {img['filename']}: {e}")

    project_service.refresh_project_stats()
    project_service.save_project_metadata()

    return {
        "processed_count": processed_count,
        "total_detections": total_detections,
        "results": results_summary
    }
