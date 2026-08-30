import colorsys
from pathlib import Path
from typing import Dict, List, Any, Optional

def generate_distinct_color(index: int, total: int) -> str:
    """Generate high-contrast, visually distinct hex colors using Golden Ratio HSV."""
    if total <= 0:
        total = 1
    golden_ratio_conjugate = 0.618033988749895
    h = (index * golden_ratio_conjugate) % 1.0
    s = 0.85
    v = 0.95
    r, g, b = colorsys.hsv_to_rgb(h, s, v)
    return f"#{int(r * 255):02x}{int(g * 255):02x}{int(b * 255):02x}"

def parse_classes_from_file(file_path: Path) -> List[Dict[str, Any]]:
    """
    Parse any custom classes.txt file into structured registry items.
    Each non-empty, non-comment line becomes a class.
    """
    if not file_path.exists():
        return []

    classes = []
    with open(file_path, "r", encoding="utf-8") as f:
        lines = [line.strip() for line in f if line.strip() and not line.startswith("#")]

    total = len(lines)
    for idx, name in enumerate(lines):
        color = generate_distinct_color(idx, total)
        # Use first character or short symbol as glyph display if short, else abbreviation
        display_glyph = name if len(name) <= 3 else name[:2].upper()
        classes.append({
            "id": idx,
            "name": name,
            "character": display_glyph,
            "color": color,
            "type": "custom"
        })

    return classes

class ClassRegistryManager:
    def __init__(self):
        self._current_classes: List[Dict[str, Any]] = []
        self._current_classes_path: Optional[Path] = None

    def set_classes_from_file(self, file_path: Path) -> List[Dict[str, Any]]:
        self._current_classes = parse_classes_from_file(file_path)
        self._current_classes_path = file_path
        return self._current_classes

    def set_classes_from_list(self, names: List[str]) -> List[Dict[str, Any]]:
        total = len(names)
        classes = []
        for idx, name in enumerate(names):
            color = generate_distinct_color(idx, total)
            display_glyph = name if len(name) <= 3 else name[:2].upper()
            classes.append({
                "id": idx,
                "name": name,
                "character": display_glyph,
                "color": color,
                "type": "custom"
            })
        self._current_classes = classes
        return classes

    @property
    def current_classes(self) -> List[Dict[str, Any]]:
        return self._current_classes

    @property
    def total_count(self) -> int:
        return len(self._current_classes)

    def get_class_info(self, class_id: int) -> Dict[str, Any]:
        if 0 <= class_id < len(self._current_classes):
            return self._current_classes[class_id]
        return {
            "id": class_id,
            "name": f"class_{class_id}",
            "character": str(class_id),
            "color": generate_distinct_color(class_id, max(10, class_id + 1)),
            "type": "unknown"
        }

class_registry = ClassRegistryManager()
