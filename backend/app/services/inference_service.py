import os
import time
import uuid
from pathlib import Path
from typing import Dict, List, Optional, Tuple, Any
import torch
from ultralytics import YOLO

from ..config import settings
from ..models import class_registry
from ..utils.validation import validate_model_against_classes
from ..schemas import ModelStatusEnum, ModelValidationReport

class InferenceService:
    def __init__(self):
        self.model: Optional[YOLO] = None
        self.model_path: Optional[Path] = None
        self.classes_file_path: Optional[Path] = None
        self.status: ModelStatusEnum = ModelStatusEnum.NOT_LOADED
        self.validation_report: Optional[ModelValidationReport] = None
        self.device: str = "0" if torch.cuda.is_available() else "cpu"

    def load_model(
        self,
        model_path: Optional[Path] = None,
        classes_file_path: Optional[Path] = None
    ) -> Tuple[bool, ModelValidationReport]:
        """Load YOLO weights and execute dynamic class validation against classes_file_path."""
        if not model_path:
            report = ModelValidationReport(
                status=ModelStatusEnum.NO_MODEL,
                model_path="",
                classes_file_path=str(classes_file_path or ""),
                model_classes_count=0,
                registry_classes_count=class_registry.total_count,
                is_blocked=False,
                message="No model specified (Manual annotation mode).",
                class_comparison=[]
            )
            self.status = ModelStatusEnum.NO_MODEL
            self.validation_report = report
            self.model = None
            return True, report

        self.model_path = Path(model_path).resolve()
        if classes_file_path:
            self.classes_file_path = Path(classes_file_path).resolve()

        if not self.model_path.exists():
            report = ModelValidationReport(
                status=ModelStatusEnum.ERROR,
                model_path=str(self.model_path),
                classes_file_path=str(self.classes_file_path or ""),
                model_classes_count=0,
                registry_classes_count=class_registry.total_count,
                is_blocked=True,
                message=f"Model file not found at: {self.model_path}",
                class_comparison=[]
            )
            self.status = ModelStatusEnum.ERROR
            self.validation_report = report
            self.model = None
            return False, report

        try:
            print(f"Loading YOLO model from: {self.model_path}")
            model = YOLO(str(self.model_path))
            model_names = model.names

            # If classes_file_path is provided, validate; otherwise initialize registry from model
            if self.classes_file_path and self.classes_file_path.exists():
                is_valid, msg, comparison = validate_model_against_classes(model_names, self.classes_file_path)
                class_registry.set_classes_from_file(self.classes_file_path)
            else:
                names_list = [model_names[i] for i in sorted(model_names.keys())]
                class_registry.set_classes_from_list(names_list)
                is_valid = True
                msg = f"Auto-loaded {len(names_list)} classes from model."
                comparison = [{"id": i, "expected_name": name, "model_name": name, "status": "MATCH"} for i, name in enumerate(names_list)]

            if is_valid:
                self.model = model
                self.status = ModelStatusEnum.LOADED
                report = ModelValidationReport(
                    status=ModelStatusEnum.LOADED,
                    model_path=str(self.model_path),
                    classes_file_path=str(self.classes_file_path or ""),
                    model_classes_count=len(model_names),
                    registry_classes_count=class_registry.total_count,
                    is_blocked=False,
                    message=msg,
                    class_comparison=comparison
                )
            else:
                self.model = None
                self.status = ModelStatusEnum.BLOCKED
                report = ModelValidationReport(
                    status=ModelStatusEnum.BLOCKED,
                    model_path=str(self.model_path),
                    classes_file_path=str(self.classes_file_path or ""),
                    model_classes_count=len(model_names) if model_names else 0,
                    registry_classes_count=class_registry.total_count,
                    is_blocked=True,
                    message=f"Validation failed: {msg}",
                    class_comparison=comparison
                )

            self.validation_report = report
            return is_valid, report

        except Exception as e:
            self.status = ModelStatusEnum.ERROR
            report = ModelValidationReport(
                status=ModelStatusEnum.ERROR,
                model_path=str(self.model_path),
                classes_file_path=str(self.classes_file_path or ""),
                model_classes_count=0,
                registry_classes_count=class_registry.total_count,
                is_blocked=True,
                message=f"Error loading model: {str(e)}",
                class_comparison=[]
            )
            self.validation_report = report
            self.model = None
            return False, report

    def predict_image(
        self,
        image_path: Path,
        conf: float = 0.35,
        imgsz: int = 1024,
        max_det: int = 3000,
        iou: float = 0.45,
        device: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        """Run YOLO inference with configurable max_det (up to 3000+ objects per page)."""
        if self.model is None or self.status != ModelStatusEnum.LOADED:
            raise RuntimeError(f"Cannot run inference: Model is not loaded (Status: {self.status})")

        dev = device if device is not None else self.device
        if dev == "0" and not torch.cuda.is_available():
            dev = "cpu"

        results = self.model.predict(
            source=str(image_path),
            conf=conf,
            imgsz=imgsz,
            max_det=max_det,
            iou=iou,
            device=dev,
            verbose=False
        )

        detections = []
        now_str = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())

        if results and len(results) > 0:
            boxes = results[0].boxes
            for box in boxes:
                cls_id = int(box.cls[0].item())
                confidence = float(box.conf[0].item())
                xyxy = box.xyxy[0].tolist()

                class_info = class_registry.get_class_info(cls_id)
                char = class_info.get("character", str(cls_id))
                name = class_info.get("name", f"class_{cls_id}")

                detections.append({
                    "id": str(uuid.uuid4())[:8],
                    "class_id": cls_id,
                    "class_name": name,
                    "character": char,
                    "confidence": round(confidence, 4),
                    "x1": round(xyxy[0], 2),
                    "y1": round(xyxy[1], 2),
                    "x2": round(xyxy[2], 2),
                    "y2": round(xyxy[3], 2),
                    "source": "AUTO",
                    "visible": True,
                    "created_at": now_str,
                    "updated_at": now_str
                })

        return detections

inference_service = InferenceService()
