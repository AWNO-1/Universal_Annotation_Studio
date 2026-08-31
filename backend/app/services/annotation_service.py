import json
import time
import uuid
from pathlib import Path
from typing import Dict, List, Optional, Any, Tuple

from ..models import class_registry
from ..schemas import AnnotationSchema, ImageStatus, AnnotationSource
from ..utils.validation import validate_bounding_box

class AnnotationService:
    def get_annotations_path(self, project_dir: Path, image_id: str) -> Path:
        ann_dir = project_dir / "annotations"
        ann_dir.mkdir(parents=True, exist_ok=True)
        return ann_dir / f"{image_id}.json"

    def get_predictions_path(self, project_dir: Path, image_id: str) -> Path:
        pred_dir = project_dir / "predictions"
        pred_dir.mkdir(parents=True, exist_ok=True)
        return pred_dir / f"{image_id}.json"

    def load_annotations(self, project_dir: Path, image_id: str) -> Dict[str, Any]:
        path = self.get_annotations_path(project_dir, image_id)
        if not path.exists():
            return {
                "image_id": image_id,
                "annotations": [],
                "reviewed_classes": [],
                "status": ImageStatus.UNANNOTATED.value,
                "last_saved": None
            }
        
        try:
            with open(path, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception as e:
            print(f"Error loading annotations for {image_id}: {e}")
            return {
                "image_id": image_id,
                "annotations": [],
                "reviewed_classes": [],
                "status": ImageStatus.UNANNOTATED.value,
                "last_saved": None
            }

    def save_annotations(
        self,
        project_dir: Path,
        image_id: str,
        annotations: List[Dict[str, Any]],
        status: Optional[str] = None,
        reviewed_classes: Optional[List[int]] = None,
        img_w: Optional[int] = None,
        img_h: Optional[int] = None
    ) -> Dict[str, Any]:
        cleaned_annotations = []
        now_str = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())

        for ann in annotations:
            cls_id = int(ann.get("class_id", 0))
            if cls_id < 0:
                continue

            x1 = float(ann.get("x1", 0.0))
            y1 = float(ann.get("y1", 0.0))
            x2 = float(ann.get("x2", 0.0))
            y2 = float(ann.get("y2", 0.0))

            if img_w and img_h:
                is_valid_box, _ = validate_bounding_box(x1, y1, x2, y2, img_w, img_h)
                if not is_valid_box:
                    continue

            class_info = class_registry.get_class_info(cls_id)
            ann_id = str(ann.get("id") or uuid.uuid4().hex[:8])
            source = ann.get("source", AnnotationSource.HUMAN.value)

            cleaned_annotations.append({
                "id": ann_id,
                "class_id": cls_id,
                "class_name": class_info.get("name", f"class_{cls_id}"),
                "character": class_info.get("character", str(cls_id)),
                "confidence": round(float(ann.get("confidence", 1.0)), 4),
                "x1": round(min(x1, x2), 2),
                "y1": round(min(y1, y2), 2),
                "x2": round(max(x1, x2), 2),
                "y2": round(max(y1, y2), 2),
                "source": source,
                "visible": bool(ann.get("visible", True)),
                "created_at": ann.get("created_at") or now_str,
                "updated_at": now_str
            })

        if status is None:
            if len(cleaned_annotations) == 0:
                final_status = ImageStatus.UNANNOTATED.value
            else:
                has_human = any(a["source"] in ["HUMAN", "EDITED"] for a in cleaned_annotations)
                final_status = ImageStatus.IN_REVIEW.value if has_human else ImageStatus.PRE_ANNOTATED.value
        else:
            final_status = status

        save_data = {
            "image_id": image_id,
            "annotations": cleaned_annotations,
            "reviewed_classes": reviewed_classes or [],
            "status": final_status,
            "annotation_count": len(cleaned_annotations),
            "last_saved": now_str
        }

        path = self.get_annotations_path(project_dir, image_id)
        with open(path, "w", encoding="utf-8") as f:
            json.dump(save_data, f, ensure_ascii=False, indent=2)

        return save_data

    def save_raw_predictions(
        self,
        project_dir: Path,
        image_id: str,
        predictions: List[Dict[str, Any]]
    ) -> None:
        pred_path = self.get_predictions_path(project_dir, image_id)
        with open(pred_path, "w", encoding="utf-8") as f:
            json.dump({
                "image_id": image_id,
                "predictions": predictions,
                "saved_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
            }, f, ensure_ascii=False, indent=2)

    def merge_predictions_with_annotations(
        self,
        existing_annotations: List[Dict[str, Any]],
        new_predictions: List[Dict[str, Any]],
        preserve_human: bool = True
    ) -> List[Dict[str, Any]]:
        if not preserve_human:
            return new_predictions

        human_edited = [a for a in existing_annotations if a.get("source") in ["HUMAN", "EDITED"]]
        result = list(human_edited)
        
        for pred in new_predictions:
            pred_box = (pred["x1"], pred["y1"], pred["x2"], pred["y2"])
            duplicate = False
            for h in human_edited:
                h_box = (h["x1"], h["y1"], h["x2"], h["y2"])
                if self._box_iou(pred_box, h_box) > 0.6 and pred["class_id"] == h["class_id"]:
                    duplicate = True
                    break
            if not duplicate:
                result.append(pred)
                
        return result

    def adjust_annotations_for_crop(
        self,
        annotations: List[Dict[str, Any]],
        crop_x1: float,
        crop_y1: float,
        crop_x2: float,
        crop_y2: float
    ) -> List[Dict[str, Any]]:
        min_crop_x = min(crop_x1, crop_x2)
        min_crop_y = min(crop_y1, crop_y2)
        max_crop_x = max(crop_x1, crop_x2)
        max_crop_y = max(crop_y1, crop_y2)

        adjusted = []
        for ann in annotations:
            box_x1 = ann["x1"]
            box_y1 = ann["y1"]
            box_x2 = ann["x2"]
            box_y2 = ann["y2"]

            inter_x1 = max(min_crop_x, min(box_x1, box_x2))
            inter_y1 = max(min_crop_y, min(box_y1, box_y2))
            inter_x2 = min(max_crop_x, max(box_x1, box_x2))
            inter_y2 = min(max_crop_y, max(box_y1, box_y2))

            inter_w = inter_x2 - inter_x1
            inter_h = inter_y2 - inter_y1

            if inter_w >= 4 and inter_h >= 4:
                new_ann = dict(ann)
                new_ann["x1"] = round(inter_x1 - min_crop_x, 2)
                new_ann["y1"] = round(inter_y1 - min_crop_y, 2)
                new_ann["x2"] = round(inter_x2 - min_crop_x, 2)
                new_ann["y2"] = round(inter_y2 - min_crop_y, 2)
                adjusted.append(new_ann)

        return adjusted

    def rotate_annotations(
        self,
        annotations: List[Dict[str, Any]],
        angle: int,
        orig_w: int,
        orig_h: int
    ) -> List[Dict[str, Any]]:
        """Rotate bounding box coordinates matching image rotation."""
        norm_angle = angle % 360
        rotated_anns = []

        for ann in annotations:
            x1, y1 = float(ann["x1"]), float(ann["y1"])
            x2, y2 = float(ann["x2"]), float(ann["y2"])
            new_ann = dict(ann)

            if norm_angle == 90:
                nx1 = min(orig_h - y1, orig_h - y2)
                ny1 = min(x1, x2)
                nx2 = max(orig_h - y1, orig_h - y2)
                ny2 = max(x1, x2)
            elif norm_angle == 180:
                nx1 = orig_w - max(x1, x2)
                ny1 = orig_h - max(y1, y2)
                nx2 = orig_w - min(x1, x2)
                ny2 = orig_h - min(y1, y2)
            elif norm_angle == 270:
                nx1 = min(y1, y2)
                ny1 = min(orig_w - x1, orig_w - x2)
                nx2 = max(y1, y2)
                ny2 = max(orig_w - x1, orig_w - x2)
            else:
                nx1, ny1, nx2, ny2 = x1, y1, x2, y2

            new_ann["x1"] = round(nx1, 2)
            new_ann["y1"] = round(ny1, 2)
            new_ann["x2"] = round(nx2, 2)
            new_ann["y2"] = round(ny2, 2)
            rotated_anns.append(new_ann)

        return rotated_anns

    def delete_annotation_file(self, project_dir: Path, image_id: str) -> None:
        path = self.get_annotations_path(project_dir, image_id)
        if path.exists():
            try:
                path.unlink()
            except Exception:
                pass
        pred_path = self.get_predictions_path(project_dir, image_id)
        if pred_path.exists():
            try:
                pred_path.unlink()
            except Exception:
                pass

    def _box_iou(self, boxA: Tuple[float, float, float, float], boxB: Tuple[float, float, float, float]) -> float:
        xA = max(boxA[0], boxB[0])
        yA = max(boxA[1], boxB[1])
        xB = min(boxA[2], boxB[2])
        yB = min(boxA[3], boxB[3])

        interArea = max(0.0, xB - xA) * max(0.0, yB - yA)
        boxAArea = max(0.0, boxA[2] - boxA[0]) * max(0.0, boxA[3] - boxA[1])
        boxBArea = max(0.0, boxB[2] - boxB[0]) * max(0.0, boxB[3] - boxB[1])

        iou = interArea / float(boxAArea + boxBArea - interArea + 1e-6)
        return iou

annotation_service = AnnotationService()

