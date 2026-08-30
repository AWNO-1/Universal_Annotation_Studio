from typing import Tuple, Dict, Any, List

def xyxy_to_yolo(
    x1: float,
    y1: float,
    x2: float,
    y2: float,
    img_width: int,
    height: int
) -> Tuple[float, float, float, float]:
    """Convert absolute pixel coordinates (x1, y1, x2, y2) to YOLO format (xc, yc, w, h) in [0, 1]."""
    if img_width <= 0 or height <= 0:
        raise ValueError("Image dimensions must be positive.")

    min_x = min(x1, x2)
    max_x = max(x1, x2)
    min_y = min(y1, y2)
    max_y = max(y1, y2)

    box_w = max_x - min_x
    box_h = max_y - min_y

    xc = min_x + (box_w / 2.0)
    yc = min_y + (box_h / 2.0)

    # Normalize to [0.0, 1.0] and clamp
    norm_xc = max(0.0, min(1.0, xc / img_width))
    norm_yc = max(0.0, min(1.0, yc / height))
    norm_w  = max(0.0, min(1.0, box_w / img_width))
    norm_h  = max(0.0, min(1.0, box_h / height))

    return (round(norm_xc, 6), round(norm_yc, 6), round(norm_w, 6), round(norm_h, 6))

def yolo_to_xyxy(
    norm_xc: float,
    norm_yc: float,
    norm_w: float,
    norm_h: float,
    img_width: int,
    height: int
) -> Tuple[float, float, float, float]:
    """Convert normalized YOLO format (xc, yc, w, h) to absolute pixel coordinates (x1, y1, x2, y2)."""
    abs_xc = norm_xc * img_width
    abs_yc = norm_yc * height
    abs_w  = norm_w * img_width
    abs_h  = norm_h * height

    x1 = abs_xc - (abs_w / 2.0)
    y1 = abs_yc - (abs_h / 2.0)
    x2 = abs_xc + (abs_w / 2.0)
    y2 = abs_yc + (abs_h / 2.0)

    # Clamp to image boundary
    x1 = max(0.0, min(float(img_width), x1))
    y1 = max(0.0, min(float(height), y1))
    x2 = max(0.0, min(float(img_width), x2))
    y2 = max(0.0, min(float(height), y2))

    return (round(x1, 2), round(y1, 2), round(x2, 2), round(y2, 2))

def clamp_box_to_image(
    x1: float,
    y1: float,
    x2: float,
    y2: float,
    img_width: int,
    height: int
) -> Tuple[float, float, float, float]:
    """Clamp pixel bounding box tightly within image boundaries."""
    min_x = max(0.0, min(float(img_width), min(x1, x2)))
    max_x = max(0.0, min(float(img_width), max(x1, x2)))
    min_y = max(0.0, min(float(height), min(y1, y2)))
    max_y = max(0.0, min(float(height), max(y1, y2)))
    return (round(min_x, 2), round(min_y, 2), round(max_x, 2), round(max_y, 2))
