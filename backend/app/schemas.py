from typing import List, Optional, Dict, Any
from enum import Enum
from pydantic import BaseModel, Field

class AnnotationSource(str, Enum):
    AUTO = "AUTO"
    HUMAN = "HUMAN"
    EDITED = "EDITED"

class ImageStatus(str, Enum):
    UNANNOTATED = "UNANNOTATED"
    PRE_ANNOTATED = "PRE_ANNOTATED"
    IN_REVIEW = "IN_REVIEW"
    REVIEWED = "REVIEWED"
    EXPORTED = "EXPORTED"

class ModelStatusEnum(str, Enum):
    LOADED = "LOADED"
    BLOCKED = "BLOCKED"
    ERROR = "ERROR"
    NOT_LOADED = "NOT_LOADED"
    NO_MODEL = "NO_MODEL"

class AnnotationSchema(BaseModel):
    id: str
    class_id: int = Field(..., ge=0, description="Class ID must be >= 0")
    class_name: str
    character: str
    confidence: Optional[float] = Field(default=1.0, ge=0.0, le=1.0)
    x1: float
    y1: float
    x2: float
    y2: float
    source: AnnotationSource = AnnotationSource.AUTO
    visible: bool = True
    created_at: Optional[str] = None
    updated_at: Optional[str] = None

class AnnotationCreateUpdate(BaseModel):
    id: Optional[str] = None
    class_id: int = Field(..., ge=0)
    class_name: Optional[str] = None
    character: Optional[str] = None
    confidence: Optional[float] = 1.0
    x1: float
    y1: float
    x2: float
    y2: float
    source: Optional[AnnotationSource] = AnnotationSource.HUMAN
    visible: Optional[bool] = True

class SaveAnnotationsRequest(BaseModel):
    annotations: List[AnnotationCreateUpdate]
    status: Optional[ImageStatus] = None
    reviewed_classes: Optional[List[int]] = None

class ImageItemSchema(BaseModel):
    id: str
    filename: str
    path: str
    width: int
    height: int
    size_bytes: int
    status: ImageStatus = ImageStatus.UNANNOTATED
    annotation_count: int = 0
    reviewed_classes: List[int] = []

class ProjectSchema(BaseModel):
    id: str
    name: str
    image_folder: str
    classes_file: str
    model_path: Optional[str] = None
    total_images: int = 0
    reviewed_images: int = 0
    total_annotations: int = 0
    status: str = "ACTIVE"
    created_at: str
    updated_at: str

class OpenFolderRequest(BaseModel):
    folder_path: str
    project_name: Optional[str] = None
    classes_file_path: Optional[str] = None
    model_path: Optional[str] = None

class SelectModelRequest(BaseModel):
    model_path: str
    classes_file_path: Optional[str] = None

class ModelValidationReport(BaseModel):
    status: ModelStatusEnum
    model_path: str
    classes_file_path: str
    model_classes_count: int
    registry_classes_count: int
    is_blocked: bool
    message: str
    class_comparison: List[Dict[str, Any]]

class InferenceImageRequest(BaseModel):
    conf: Optional[float] = 0.35
    imgsz: Optional[int] = 1024
    max_det: Optional[int] = 1500
    iou: Optional[float] = 0.45
    device: Optional[str] = None
    preserve_human: Optional[bool] = True

class InferenceBatchRequest(BaseModel):
    image_ids: Optional[List[str]] = None
    skip_reviewed: Optional[bool] = True
    conf: Optional[float] = 0.35
    imgsz: Optional[int] = 1024
    max_det: Optional[int] = 1500
    iou: Optional[float] = 0.45
    device: Optional[str] = None


class ExportYoloRequest(BaseModel):
    split_mode: str = "ALL"  # "ALL" or "TRAIN_VAL_TEST"
    train_ratio: Optional[float] = 0.8
    val_ratio: Optional[float] = 0.1
    test_ratio: Optional[float] = 0.1
    only_reviewed: Optional[bool] = False
    output_folder_name: Optional[str] = "yolo_dataset"

class ExportValidationResult(BaseModel):
    valid: bool
    total_exported: int
    total_boxes: int
    issues: List[str]
    export_path: str
