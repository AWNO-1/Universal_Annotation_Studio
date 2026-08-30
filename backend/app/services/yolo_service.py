import shutil
import random
from pathlib import Path
from typing import Dict, List, Any, Tuple

from ..models import class_registry
from ..utils.coordinates import xyxy_to_yolo
from ..schemas import ExportValidationResult
from .annotation_service import annotation_service

class YoloService:
    def export_dataset(
        self,
        project_dir: Path,
        images: List[Dict[str, Any]],
        split_mode: str = "ALL",
        train_ratio: float = 0.8,
        val_ratio: float = 0.1,
        test_ratio: float = 0.1,
        only_reviewed: bool = False,
        output_folder_name: str = "yolo_dataset"
    ) -> ExportValidationResult:
        """Export annotations in standard YOLO format with data.yaml."""
        export_dir = project_dir / "exports" / output_folder_name
        if export_dir.exists():
            shutil.rmtree(export_dir)
        export_dir.mkdir(parents=True, exist_ok=True)

        if only_reviewed:
            export_images = [img for img in images if img.get("status") == "REVIEWED"]
        else:
            export_images = [img for img in images if img.get("annotation_count", 0) > 0]

        total_boxes = 0
        issues = []

        if not export_images:
            return ExportValidationResult(
                valid=False,
                total_exported=0,
                total_boxes=0,
                issues=["No annotated images found matching export criteria."],
                export_path=str(export_dir.resolve())
            )

        classes_list = class_registry.current_classes
        class_names = [c["name"] for c in classes_list]
        nc = len(class_names)

        # Write classes.txt
        with open(export_dir / "classes.txt", "w", encoding="utf-8") as f:
            for name in class_names:
                f.write(f"{name}\n")

        # Determine splits
        splits_map: Dict[str, str] = {}
        if split_mode == "TRAIN_VAL_TEST":
            shuffled = list(export_images)
            random.seed(42)
            random.shuffle(shuffled)
            n_total = len(shuffled)
            n_train = int(n_total * train_ratio)
            n_val = int(n_total * val_ratio)
            
            for idx, img in enumerate(shuffled):
                if idx < n_train:
                    splits_map[img["id"]] = "train"
                elif idx < n_train + n_val:
                    splits_map[img["id"]] = "val"
                else:
                    splits_map[img["id"]] = "test"
                    
            for sp in ["train", "val", "test"]:
                (export_dir / "images" / sp).mkdir(parents=True, exist_ok=True)
                (export_dir / "labels" / sp).mkdir(parents=True, exist_ok=True)
        else:
            for img in export_images:
                splits_map[img["id"]] = "all"
            (export_dir / "images").mkdir(parents=True, exist_ok=True)
            (export_dir / "labels").mkdir(parents=True, exist_ok=True)

        # Export each image and label file
        for img in export_images:
            img_id = img["id"]
            img_path = Path(img["path"])
            split = splits_map.get(img_id, "all")

            if split_mode == "TRAIN_VAL_TEST":
                dest_img = export_dir / "images" / split / img_path.name
                dest_label = export_dir / "labels" / split / f"{img_path.stem}.txt"
            else:
                dest_img = export_dir / "images" / img_path.name
                dest_label = export_dir / "labels" / f"{img_path.stem}.txt"

            shutil.copy2(img_path, dest_img)

            ann_data = annotation_service.load_annotations(project_dir, img_id)
            anns = ann_data.get("annotations", [])
            lines = []

            for ann in anns:
                cid = ann["class_id"]
                if cid >= nc:
                    issues.append(f"Image {img_path.name}: class_id {cid} >= nc {nc}")
                    continue

                xc, yc, w, h = xyxy_to_yolo(
                    ann["x1"], ann["y1"], ann["x2"], ann["y2"],
                    img["width"], img["height"]
                )
                lines.append(f"{cid} {xc:.6f} {yc:.6f} {w:.6f} {h:.6f}")
                total_boxes += 1

            with open(dest_label, "w", encoding="utf-8") as f:
                f.write("\n".join(lines) + ("\n" if lines else ""))

        # Generate data.yaml
        yaml_lines = [
            f"# Universal YOLO Dataset YAML",
            f"path: {export_dir.resolve().as_posix()}",
        ]
        if split_mode == "TRAIN_VAL_TEST":
            yaml_lines.extend([
                "train: images/train",
                "val: images/val",
                "test: images/test",
            ])
        else:
            yaml_lines.extend([
                "train: images",
                "val: images",
            ])
        yaml_lines.append(f"nc: {nc}")
        yaml_lines.append("names:")
        for idx, name in enumerate(class_names):
            yaml_lines.append(f"  {idx}: '{name}'")

        with open(export_dir / "data.yaml", "w", encoding="utf-8") as f:
            f.write("\n".join(yaml_lines) + "\n")

        return ExportValidationResult(
            valid=len(issues) == 0,
            total_exported=len(export_images),
            total_boxes=total_boxes,
            issues=issues,
            export_path=str(export_dir.resolve())
        )

yolo_service = YoloService()
