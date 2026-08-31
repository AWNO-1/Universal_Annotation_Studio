import json
import os
import shutil
import time
import uuid
import re
from pathlib import Path
from typing import Dict, List, Optional, Any, Tuple

from ..config import settings
from ..schemas import ProjectSchema, ImageStatus
from ..models import class_registry
from .image_service import image_service
from .annotation_service import annotation_service

class ProjectService:
    def __init__(self):
        self.current_project: Optional[Dict[str, Any]] = None
        self.current_project_dir: Optional[Path] = None
        self.last_project_file = settings.CACHE_DIR / "last_project.txt"
        self.last_project_file.parent.mkdir(parents=True, exist_ok=True)
        self._auto_load_last_project()

    def _auto_load_last_project(self) -> bool:
        """Auto-load last active project if available on disk."""
        try:
            if self.last_project_file.exists():
                last_dir_str = self.last_project_file.read_text(encoding="utf-8").strip()
                if last_dir_str:
                    last_dir = Path(last_dir_str)
                    if last_dir.exists() and (last_dir / "project.json").exists():
                        return self._load_project_from_dir(last_dir) is not None
        except Exception as e:
            print(f"Failed to auto-load last project: {e}")
        return False

    def _load_project_from_dir(self, p_dir: Path) -> Dict[str, Any]:
        """Load and activate a project from a directory containing project.json."""
        with open(p_dir / "project.json", "r", encoding="utf-8") as f:
            data = json.load(f)

        img_folder_str = data.get("image_folder", "")
        img_folder = Path(img_folder_str) if img_folder_str else None

        # Resolve images: check image_folder, or p_dir / "images", or p_dir itself
        images = []
        if img_folder and img_folder.exists() and img_folder.is_dir():
            images, _, _, _ = image_service.scan_folder(img_folder)
        elif (p_dir / "images").exists() and (p_dir / "images").is_dir():
            images, _, _, _ = image_service.scan_folder(p_dir / "images")
            data["image_folder"] = str((p_dir / "images").resolve())
        else:
            images, _, _, _ = image_service.scan_folder(p_dir)
            data["image_folder"] = str(p_dir.resolve())

        # If data already had images with metadata, keep them if valid
        if not images and data.get("images"):
            images = data.get("images", [])

        data["images"] = images

        # Load classes for project
        classes_file = data.get("classes_file")
        if classes_file and Path(classes_file).exists():
            class_registry.set_classes_from_file(Path(classes_file))
        elif (p_dir / "classes.txt").exists():
            class_registry.set_classes_from_file(p_dir / "classes.txt")
        elif img_folder and (img_folder / "classes.txt").exists():
            class_registry.set_classes_from_file(img_folder / "classes.txt")
        elif settings.DEFAULT_CLASSES_FILE.exists():
            class_registry.set_classes_from_file(settings.DEFAULT_CLASSES_FILE)

        self.current_project = data
        self.current_project_dir = p_dir
        
        try:
            self.last_project_file.write_text(str(p_dir.resolve()), encoding="utf-8")
        except Exception:
            pass

        self.refresh_project_stats()
        self.save_project_metadata()
        return self.get_project_summary()

    def get_projects_list(self) -> List[Dict[str, Any]]:
        """List all locally saved projects across Studio projects and external Labeler projects."""
        search_dirs = [settings.PROJECTS_DIR]
        labeler_projects = Path("D:/Labeler/projects")
        if labeler_projects.exists() and labeler_projects.is_dir():
            search_dirs.append(labeler_projects)

        projects = []
        seen_dirs = set()

        for parent in search_dirs:
            if not parent.exists():
                continue
            for p in sorted(parent.iterdir(), key=lambda x: x.stat().st_mtime if x.exists() else 0, reverse=True):
                p_real = str(p.resolve())
                if p.is_dir() and (p / "project.json").exists() and p_real not in seen_dirs:
                    seen_dirs.add(p_real)
                    try:
                        with open(p / "project.json", "r", encoding="utf-8") as f:
                            data = json.load(f)
                        
                        ann_dir = p / "annotations"
                        box_count = 0
                        if ann_dir.exists():
                            for af in ann_dir.glob("*.json"):
                                try:
                                    with open(af, "r", encoding="utf-8") as aff:
                                        ad = json.load(aff)
                                        box_count += len(ad.get("annotations", []))
                                except Exception:
                                    pass

                        data["project_dir"] = str(p.resolve())
                        data["total_boxes_on_disk"] = box_count
                        projects.append(data)
                    except Exception as e:
                        print(f"Error reading project at {p}: {e}")
        return projects

    def open_or_create_project(
        self,
        folder_path_str: str,
        project_name: Optional[str] = None,
        classes_file_path_str: Optional[str] = None,
        model_path_str: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Open an existing project folder or initialize a new project around an image folder.
        Automatically detects existing project.json and annotations!
        """
        folder_path = Path(folder_path_str.strip(' "\'')).resolve()
        if not folder_path.exists() or not folder_path.is_dir():
            raise FileNotFoundError(f"Folder path does not exist: {folder_path}")

        # Case 1: The folder is ALREADY a project folder containing project.json!
        if (folder_path / "project.json").exists():
            print(f"Detected existing project at: {folder_path}")
            if classes_file_path_str and Path(classes_file_path_str).exists():
                shutil.copy2(Path(classes_file_path_str), folder_path / "classes.txt")
            return self._load_project_from_dir(folder_path)

        # Case 2: Standard image folder -> scan and create/link project
        images, total_found, valid_count, invalid_count = image_service.scan_folder(folder_path)

        if not project_name:
            project_name = f"Project_{folder_path.name}"
            
        # Create a safe directory name (Unicode friendly)
        safe_name = re.sub(r'[<>:"/\\|?*]', '_', project_name).strip()
        if not safe_name:
            safe_name = f"Project_{uuid.uuid4().hex[:6]}"

        project_dir = settings.PROJECTS_DIR / safe_name
        project_dir.mkdir(parents=True, exist_ok=True)
        (project_dir / "annotations").mkdir(parents=True, exist_ok=True)
        (project_dir / "predictions").mkdir(parents=True, exist_ok=True)

        # Classes file resolution:
        classes_file_path = None
        if classes_file_path_str and Path(classes_file_path_str.strip(' "\'')).exists():
            classes_file_path = Path(classes_file_path_str.strip(' "\'')).resolve()
        elif (folder_path / "classes.txt").exists():
            classes_file_path = folder_path / "classes.txt"
        elif (project_dir / "classes.txt").exists():
            classes_file_path = project_dir / "classes.txt"
        elif settings.DEFAULT_CLASSES_FILE.exists():
            classes_file_path = settings.DEFAULT_CLASSES_FILE

        if classes_file_path and classes_file_path.exists():
            local_classes = project_dir / "classes.txt"
            if not local_classes.exists() or local_classes.resolve() != classes_file_path.resolve():
                try:
                    shutil.copy2(classes_file_path, local_classes)
                except Exception:
                    pass
            class_registry.set_classes_from_file(classes_file_path)

        # Sync existing annotations from folder_path/annotations if present
        source_ann_dir = folder_path / "annotations"
        if source_ann_dir.exists() and source_ann_dir.is_dir():
            for ann_file in source_ann_dir.glob("*.json"):
                dest_file = project_dir / "annotations" / ann_file.name
                if not dest_file.exists() or dest_file.stat().st_size < ann_file.stat().st_size:
                    try:
                        shutil.copy2(ann_file, dest_file)
                    except Exception:
                        pass

        now_str = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        proj_json_path = project_dir / "project.json"

        if proj_json_path.exists():
            try:
                with open(proj_json_path, "r", encoding="utf-8") as f:
                    project_data = json.load(f)
            except Exception:
                project_data = {}
        else:
            project_data = {
                "id": str(uuid.uuid4())[:8],
                "name": project_name,
                "created_at": now_str
            }

        project_data["image_folder"] = str(folder_path.resolve())
        project_data["classes_file"] = str(classes_file_path.resolve()) if classes_file_path else ""
        project_data["model_path"] = str(model_path_str or "")
        project_data["updated_at"] = now_str
        project_data["images"] = images

        self.current_project = project_data
        self.current_project_dir = project_dir

        try:
            self.last_project_file.write_text(str(project_dir.resolve()), encoding="utf-8")
        except Exception:
            pass

        self.refresh_project_stats()
        self.save_project_metadata()

        return self.get_project_summary()

    def load_project_by_name(self, identifier: str) -> Dict[str, Any]:
        """
        Load an existing project by path, folder name, project name, or ID.
        Works seamlessly with Arabic/Unicode names and external paths!
        """
        clean_id = identifier.strip(' "\'')
        
        # 1. Direct path check (e.g. D:\Labeler\projects\Thaana_extracted_images)
        direct_path = Path(clean_id)
        if direct_path.exists() and direct_path.is_dir() and (direct_path / "project.json").exists():
            return self._load_project_from_dir(direct_path)

        # 2. Search search directories
        search_dirs = [settings.PROJECTS_DIR]
        labeler_projects = Path("D:/Labeler/projects")
        if labeler_projects.exists():
            search_dirs.append(labeler_projects)

        for parent in search_dirs:
            if not parent.exists():
                continue
            for p in parent.iterdir():
                if p.is_dir() and (p / "project.json").exists():
                    # Check directory name match
                    if p.name == clean_id or p.name.lower() == clean_id.lower():
                        return self._load_project_from_dir(p)

                    # Check inside project.json
                    try:
                        with open(p / "project.json", "r", encoding="utf-8") as f:
                            data = json.load(f)
                        if data.get("id") == clean_id or data.get("name") == clean_id:
                            return self._load_project_from_dir(p)
                        if data.get("name", "").lower() == clean_id.lower():
                            return self._load_project_from_dir(p)
                    except Exception:
                        pass

        raise FileNotFoundError(f"Project '{identifier}' not found in saved projects.")

    def refresh_project_stats(self) -> Dict[str, Any]:
        if not self.current_project or not self.current_project_dir:
            return {}

        images = self.current_project.get("images", [])
        total_boxes = 0
        auto_boxes = 0
        human_boxes = 0
        edited_boxes = 0
        reviewed_images = 0
        class_distribution = {i: 0 for i in range(class_registry.total_count)}

        for img in images:
            img_id = img["id"]
            ann_data = annotation_service.load_annotations(self.current_project_dir, img_id)
            anns = ann_data.get("annotations", [])
            img_status = ann_data.get("status", ImageStatus.UNANNOTATED.value)
            
            img["status"] = img_status
            img["annotation_count"] = len(anns)
            img["reviewed_classes"] = ann_data.get("reviewed_classes", [])
            
            for a in anns:
                cid = a["class_id"]
                if 0 <= cid < class_registry.total_count:
                    class_distribution[cid] = class_distribution.get(cid, 0) + 1
                    
                src = a.get("source", "AUTO")
                if src == "AUTO":
                    auto_boxes += 1
                elif src == "HUMAN":
                    human_boxes += 1
                elif src == "EDITED":
                    edited_boxes += 1

            total_boxes += len(anns)
            if img_status == ImageStatus.REVIEWED.value:
                reviewed_images += 1

        stats = {
            "total_images": len(images),
            "reviewed_images": reviewed_images,
            "progress_percent": round((reviewed_images / len(images) * 100) if images else 0.0, 1),
            "total_boxes": total_boxes,
            "auto_boxes": auto_boxes,
            "human_boxes": human_boxes,
            "edited_boxes": edited_boxes,
            "class_distribution": class_distribution
        }

        self.current_project["stats"] = stats
        return stats

    def save_project_metadata(self) -> None:
        if self.current_project and self.current_project_dir:
            proj_json_path = self.current_project_dir / "project.json"
            with open(proj_json_path, "w", encoding="utf-8") as f:
                json.dump(self.current_project, f, ensure_ascii=False, indent=2)

    def delete_image_from_project(self, image_id: str) -> bool:
        """Remove image from project and delete its annotations."""
        if not self.current_project or not self.current_project_dir:
            return False

        images = self.current_project.get("images", [])
        new_images = [img for img in images if img["id"] != image_id]
        if len(new_images) == len(images):
            return False

        self.current_project["images"] = new_images
        annotation_service.delete_annotation_file(self.current_project_dir, image_id)
        self.refresh_project_stats()
        self.save_project_metadata()
        return True

    def delete_project(self, identifier: str) -> bool:
        """Delete a project folder and its contents."""
        clean_id = identifier.strip(' "\'')
        target_dir = None

        direct_path = Path(clean_id)
        if direct_path.exists() and direct_path.is_dir() and (direct_path / "project.json").exists():
            target_dir = direct_path
        else:
            search_dirs = [settings.PROJECTS_DIR, Path("D:/Labeler/projects")]
            for parent in search_dirs:
                if not parent.exists():
                    continue
                for p in parent.iterdir():
                    if p.is_dir() and (p / "project.json").exists():
                        if p.name == clean_id or p.name.lower() == clean_id.lower():
                            target_dir = p
                            break
                        try:
                            with open(p / "project.json", "r", encoding="utf-8") as f:
                                data = json.load(f)
                            if data.get("id") == clean_id or data.get("name") == clean_id:
                                target_dir = p
                                break
                        except Exception:
                            pass
                if target_dir:
                    break

        if not target_dir or not target_dir.exists():
            raise FileNotFoundError(f"Project '{identifier}' not found.")

        # If current project is being deleted, reset active state
        if self.current_project_dir and self.current_project_dir.resolve() == target_dir.resolve():
            self.current_project = None
            self.current_project_dir = None
            if self.last_project_file.exists():
                try:
                    self.last_project_file.unlink()
                except Exception:
                    pass

        shutil.rmtree(target_dir, ignore_errors=True)
        return True

    def get_project_summary(self) -> Dict[str, Any]:
        if not self.current_project:
            if not self._auto_load_last_project():
                return {"active": False}
        
        self.refresh_project_stats()
        return {
            "active": True,
            "id": self.current_project.get("id"),
            "name": self.current_project.get("name"),
            "image_folder": self.current_project.get("image_folder"),
            "classes_file": self.current_project.get("classes_file"),
            "model_path": self.current_project.get("model_path"),
            "stats": self.current_project.get("stats", {}),
            "total_images": len(self.current_project.get("images", [])),
            "images": self.current_project.get("images", []),
            "classes": class_registry.current_classes
        }

project_service = ProjectService()

