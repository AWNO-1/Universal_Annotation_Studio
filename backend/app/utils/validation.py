from pathlib import Path
from typing import Dict, List, Tuple, Any, Optional
from ..models import class_registry

def validate_classes_file(classes_file_path: Path) -> Tuple[bool, str, List[str]]:
    """Validate a custom classes.txt file."""
    if not classes_file_path.exists():
        return False, f"Classes file not found at: {classes_file_path}", []

    with open(classes_file_path, "r", encoding="utf-8") as f:
        classes = [line.strip() for line in f if line.strip() and not line.startswith("#")]

    if len(classes) == 0:
        return False, "Classes file is empty.", []

    return True, f"Found {len(classes)} classes.", classes

def validate_model_against_classes(
    model_names: Dict[int, str],
    classes_file_path: Path
) -> Tuple[bool, str, List[Dict[str, Any]]]:
    """Validate that YOLO model output classes match the provided classes.txt."""
    is_valid_file, file_msg, expected_classes = validate_classes_file(classes_file_path)
    if not is_valid_file:
        return False, file_msg, []

    expected_count = len(expected_classes)
    model_count = len(model_names)
    comparison = []

    mismatches = []
    max_count = max(expected_count, model_count)

    for i in range(max_count):
        exp_name = expected_classes[i] if i < expected_count else None
        mod_name = model_names.get(i)
        
        status = "MATCH"
        if exp_name is None:
            status = "EXTRA_IN_MODEL"
            mismatches.append(f"Class #{i}: Extra in model ({mod_name})")
        elif mod_name is None:
            status = "MISSING_IN_MODEL"
            mismatches.append(f"Class #{i}: Missing in model (expected {exp_name})")
        elif exp_name.strip() != str(mod_name).strip():
            status = "NAME_MISMATCH"
            mismatches.append(f"Class #{i}: Name mismatch (model='{mod_name}', expected='{exp_name}')")

        comparison.append({
            "id": i,
            "expected_name": exp_name or "",
            "model_name": mod_name or "",
            "status": status
        })

    if len(mismatches) > 0:
        # Check if only counts match
        if model_count == expected_count:
            return True, f"Class count matches ({model_count} classes). Some labels differ.", comparison
        return False, f"Model has {model_count} classes but classes file has {expected_count} classes.", comparison

    return True, f"Model and classes file perfectly match ({expected_count} classes).", comparison

def validate_bounding_box(
    x1: float,
    y1: float,
    x2: float,
    y2: float,
    img_w: int,
    img_h: int
) -> Tuple[bool, str]:
    """Validate bounding box has non-zero area and falls within image."""
    w = abs(x2 - x1)
    h = abs(y2 - y1)
    if w < 2 or h < 2:
        return False, f"Bounding box too small: {w}x{h} px"
    if x1 < 0 or y1 < 0 or x2 > img_w or y2 > img_h:
        return True, "Warning: box exceeds image boundaries"
    return True, "Valid"
