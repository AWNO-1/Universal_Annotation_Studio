from fastapi import APIRouter, HTTPException
from pathlib import Path
from typing import Dict, Any, List

from ..config import settings
from ..schemas import OpenFolderRequest, ProjectSchema
from ..services.project_service import project_service
from ..services.backup_service import backup_service
from ..services.inference_service import inference_service

router = APIRouter(prefix="/project", tags=["Project"])

@router.get("")
def get_current_project():
    """Get active project details and statistics."""
    summary = project_service.get_project_summary()
    return summary

@router.post("/open-folder")
def open_folder(payload: OpenFolderRequest):
    """Open an image folder and load/create an annotation project."""
    folder_path = payload.folder_path.strip(' "\'')
    if not folder_path:
        raise HTTPException(status_code=400, detail="Folder path cannot be empty.")
        
    try:
        project_data = project_service.open_or_create_project(
            folder_path_str=folder_path,
            project_name=payload.project_name,
            classes_file_path_str=payload.classes_file_path,
            model_path_str=payload.model_path
        )
        
        # Load model if specified
        if payload.model_path:
            inference_service.load_model(Path(payload.model_path), Path(payload.classes_file_path) if payload.classes_file_path else None)

        return project_data
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/list")
def list_projects():
    """List all locally saved projects."""
    return project_service.get_projects_list()

@router.post("/load-recent")
def load_recent_project(payload: Dict[str, str]):
    """Load an existing project by its directory name."""
    name = payload.get("project_name") or payload.get("name")
    if not name:
        raise HTTPException(status_code=400, detail="Project name is required.")
    try:
        return project_service.load_project_by_name(name)
    except Exception as e:
        raise HTTPException(status_code=404, detail=str(e))

@router.post("/backup")
def create_backup():
    """Create a zip backup of the active project."""
    if not project_service.current_project or not project_service.current_project_dir:
        raise HTTPException(status_code=400, detail="No active project to backup.")
        
    proj_name = project_service.current_project.get("name", "yolo_project")
    res = backup_service.create_backup(project_service.current_project_dir, proj_name)
    return res

@router.delete("/{project_identifier}")
def delete_project_endpoint(project_identifier: str):
    """Delete a saved project folder."""
    try:
        project_service.delete_project(project_identifier)
        return {
            "success": True,
            "project": project_identifier,
            "message": f"Project '{project_identifier}' deleted successfully."
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

