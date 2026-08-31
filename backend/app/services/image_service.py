import os
import shutil
from pathlib import Path
from typing import List, Dict, Tuple, Optional
from PIL import Image, ImageOps
import cv2
import numpy as np
import io
import hashlib
from ..config import settings
from ..schemas import ImageStatus

class ImageService:
    def __init__(self):
        self.thumbnail_cache_dir = settings.CACHE_DIR / "thumbnails"
        self.thumbnail_cache_dir.mkdir(parents=True, exist_ok=True)

    def scan_folder(self, folder_path: Path) -> Tuple[List[Dict[str, any]], int, int, int]:
        """Scan a directory for supported images."""
        if not folder_path.exists() or not folder_path.is_dir():
            raise FileNotFoundError(f"Folder does not exist: {folder_path}")

        images = []
        valid_count = 0
        invalid_count = 0

        for file_path in sorted(folder_path.iterdir()):
            if file_path.is_file() and file_path.suffix.lower() in settings.SUPPORTED_EXTENSIONS:
                try:
                    with Image.open(file_path) as img:
                        img = ImageOps.exif_transpose(img)
                        width, height = img.size
                        
                    img_id = hashlib.md5(file_path.name.encode("utf-8")).hexdigest()[:12]
                    
                    images.append({
                        "id": img_id,
                        "filename": file_path.name,
                        "path": str(file_path.resolve()),
                        "width": width,
                        "height": height,
                        "size_bytes": file_path.stat().st_size,
                        "status": ImageStatus.UNANNOTATED.value,
                        "annotation_count": 0,
                        "reviewed_classes": []
                    })
                    valid_count += 1
                except Exception as e:
                    print(f"Skipping unreadable image {file_path.name}: {e}")
                    invalid_count += 1

        return images, len(images) + invalid_count, valid_count, invalid_count

    def get_thumbnail_bytes(self, image_path: Path, max_size: Tuple[int, int] = (240, 240)) -> bytes:
        """Get or generate cached JPEG thumbnail for an image."""
        path_hash = hashlib.md5(f"{image_path.resolve()}_{image_path.stat().st_mtime}".encode("utf-8")).hexdigest()
        thumb_path = self.thumbnail_cache_dir / f"{path_hash}.jpg"

        if thumb_path.exists():
            return thumb_path.read_bytes()

        with Image.open(image_path) as img:
            img = ImageOps.exif_transpose(img)
            img.thumbnail(max_size, Image.Resampling.LANCZOS)
            if img.mode != "RGB":
                img = img.convert("RGB")
            
            buffer = io.BytesIO()
            img.save(buffer, format="JPEG", quality=80)
            data = buffer.getvalue()
            
        try:
            thumb_path.write_bytes(data)
        except Exception:
            pass

        return data

    def crop_image(
        self,
        image_path: Path,
        x1: float,
        y1: float,
        x2: float,
        y2: float,
        project_dir: Optional[Path] = None
    ) -> Tuple[int, int]:
        """Crop image to rectangle (x1, y1, x2, y2) and save backup."""
        if not image_path.exists():
            raise FileNotFoundError(f"Image not found: {image_path}")

        with Image.open(image_path) as img:
            img = ImageOps.exif_transpose(img)
            orig_w, orig_h = img.size

            min_x = max(0, min(orig_w, int(round(min(x1, x2)))))
            max_x = max(0, min(orig_w, int(round(max(x1, x2)))))
            min_y = max(0, min(orig_h, int(round(min(y1, y2)))))
            max_y = max(0, min(orig_h, int(round(max(y1, y2)))))

            new_w = max_x - min_x
            new_h = max_y - min_y

            if new_w < 10 or new_h < 10:
                raise ValueError(f"Crop area is too small: {new_w}x{new_h}px")

            if project_dir:
                backup_dir = project_dir / "backups" / "originals"
                backup_dir.mkdir(parents=True, exist_ok=True)
                backup_path = backup_dir / image_path.name
                if not backup_path.exists():
                    shutil.copy2(image_path, backup_path)

            cropped_img = img.crop((min_x, min_y, max_x, max_y))
            cropped_img.save(image_path, quality=95)

        return (new_w, new_h)

    def enhance_image(
        self,
        image_path: Path,
        mode: str = "auto",
        project_dir: Optional[Path] = None
    ) -> str:
        """Apply CV enhancement filter (auto, clahe, binarize, denoise, sharpen, invert)."""
        if not image_path.exists():
            raise FileNotFoundError(f"Image not found: {image_path}")

        if project_dir:
            backup_dir = project_dir / "backups" / "originals"
            backup_dir.mkdir(parents=True, exist_ok=True)
            backup_path = backup_dir / image_path.name
            if not backup_path.exists():
                shutil.copy2(image_path, backup_path)

        img_array = np.fromfile(str(image_path), dtype=np.uint8)
        img = cv2.imdecode(img_array, cv2.IMREAD_COLOR)
        if img is None:
            raise ValueError(f"Failed to decode image: {image_path}")

        if mode == "auto":
            lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB)
            l, a, b = cv2.split(lab)
            clahe = cv2.createCLAHE(clipLimit=2.5, tileGridSize=(8, 8))
            cl = clahe.apply(l)
            limg = cv2.merge((cl, a, b))
            enhanced = cv2.cvtColor(limg, cv2.COLOR_LAB2BGR)
            gaussian = cv2.GaussianBlur(enhanced, (0, 0), 2.0)
            enhanced = cv2.addWeighted(enhanced, 1.35, gaussian, -0.35, 0)
        elif mode == "clahe":
            lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB)
            l, a, b = cv2.split(lab)
            clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8, 8))
            cl = clahe.apply(l)
            enhanced = cv2.cvtColor(cv2.merge((cl, a, b)), cv2.COLOR_LAB2BGR)
        elif mode == "binarize":
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            denoised = cv2.medianBlur(gray, 3)
            _, thresh = cv2.threshold(denoised, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
            enhanced = cv2.cvtColor(thresh, cv2.COLOR_GRAY2BGR)
        elif mode == "denoise":
            enhanced = cv2.fastNlMeansDenoisingColored(img, None, 8, 8, 7, 21)
        elif mode == "sharpen":
            kernel = np.array([[0, -1, 0], [-1, 5, -1], [0, -1, 0]])
            enhanced = cv2.filter2D(img, -1, kernel)
        elif mode == "invert":
            enhanced = cv2.bitwise_not(img)
        else:
            enhanced = cv2.normalize(img, None, alpha=0, beta=255, norm_type=cv2.NORM_MINMAX)

        ext = image_path.suffix.lower()
        if ext not in [".jpg", ".jpeg", ".png", ".webp", ".bmp"]:
            ext = ".jpg"
        is_success, buffer = cv2.imencode(ext, enhanced)
        if is_success:
            with open(image_path, "wb") as f:
                f.write(buffer)

        return mode

    def rotate_image(
        self,
        image_path: Path,
        angle: int = 90,
        project_dir: Optional[Path] = None
    ) -> Tuple[int, int]:
        """Rotate image clockwise by angle degrees (90, 180, 270) and save backup."""
        if not image_path.exists():
            raise FileNotFoundError(f"Image not found: {image_path}")

        if project_dir:
            backup_dir = project_dir / "backups" / "originals"
            backup_dir.mkdir(parents=True, exist_ok=True)
            backup_path = backup_dir / image_path.name
            if not backup_path.exists():
                shutil.copy2(image_path, backup_path)

        norm_angle = angle % 360
        if norm_angle not in [90, 180, 270]:
            raise ValueError(f"Unsupported rotation angle: {angle}. Must be 90, 180, or 270.")

        with Image.open(image_path) as img:
            img = ImageOps.exif_transpose(img)
            # PIL rotate rotates counter-clockwise by default, so we pass 360 - norm_angle
            rotated = img.rotate(360 - norm_angle, expand=True)
            new_w, new_h = rotated.size
            rotated.save(image_path, quality=95)

        return (new_w, new_h)

    def restore_original(self, image_path: Path, project_dir: Path) -> Tuple[int, int]:
        """Restore unmodified original image from backup."""
        backup_path = project_dir / "backups" / "originals" / image_path.name
        if not backup_path.exists():
            raise FileNotFoundError(f"Original backup not found for {image_path.name}")

        shutil.copy2(backup_path, image_path)

        with Image.open(image_path) as img:
            w, h = img.size

        return (w, h)

image_service = ImageService()

