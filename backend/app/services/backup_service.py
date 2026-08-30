import shutil
import time
from pathlib import Path
from typing import Dict, Any

class BackupService:
    def create_backup(self, project_dir: Path, project_name: str = "yolo_project") -> Dict[str, Any]:
        """Create a zip backup of project annotations and configuration."""
        backups_dir = project_dir / "backups"
        backups_dir.mkdir(parents=True, exist_ok=True)

        timestamp = time.strftime("%Y%m%d_%H%M%S")
        zip_filename = f"{project_name}_backup_{timestamp}"
        zip_output_path = backups_dir / zip_filename

        temp_stage = backups_dir / f"stage_{timestamp}"
        temp_stage.mkdir(parents=True, exist_ok=True)

        try:
            if (project_dir / "project.json").exists():
                shutil.copy2(project_dir / "project.json", temp_stage / "project.json")
            if (project_dir / "classes.txt").exists():
                shutil.copy2(project_dir / "classes.txt", temp_stage / "classes.txt")
            if (project_dir / "annotations").exists():
                shutil.copytree(project_dir / "annotations", temp_stage / "annotations")

            archive_path = shutil.make_archive(
                base_name=str(zip_output_path),
                format="zip",
                root_dir=str(temp_stage)
            )

            archive_file = Path(archive_path)
            return {
                "success": True,
                "filename": archive_file.name,
                "size_bytes": archive_file.stat().st_size,
                "path": str(archive_file.resolve())
            }
        finally:
            if temp_stage.exists():
                shutil.rmtree(temp_stage, ignore_errors=True)

backup_service = BackupService()
