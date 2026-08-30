# 🏷️ Universal YOLO Annotation Studio

<div align="center">

![Python](https://img.shields.io/badge/Python-3.9+-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![YOLO](https://img.shields.io/badge/Ultralytics_YOLO-v8_/_v9_/_v10_/_v11-00FFFF?style=for-the-badge)
![Offline](https://img.shields.io/badge/100%25_Offline-Local_First-success?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)

**A high-performance, 100% offline, local-first annotation and AI pre-labeling tool built for document OCR, historical manuscripts, and custom YOLO object detection datasets.**

</div>

---

## ✨ Features

- 🌐 **Universal for Any Language & Domain**: Not bound to any specific alphabet. Define any custom `classes.txt` (Arabic, Latin, Cyrillic, Indic, Thaana, East Asian, or general objects like vehicles, cells, defect inspection).
- ⚡ **YOLO Auto-Pre-Annotation**: Connect any pre-trained Ultralytics YOLO model (`.pt` / YOLOv8, YOLOv9, YOLOv10, YOLOv11) to pre-annotate thousands of boxes in seconds.
- 🚀 **High-Density OCR Support (`max_det=3000`)**: Capable of detecting 500 to 3,000+ letters, diacritics, and symbols per manuscript page without artificial YOLO detection limits.
- ✂️ **Interactive Image Cropping**: Crop margins and unwanted manuscript borders with **automatic bounding box coordinate shifting**.
- 🎨 **Image Enhancement Suite**: In-app Computer Vision filters:
  - **Auto Enhance** (CLAHE in LAB color space + Unsharp Sharpening)
  - **Adaptive Contrast (CLAHE)**
  - **Otsu Binarization / OCR Threshold**
  - **Detail Sharpening**
  - **Noise Reduction (Denoise)**
  - **Color Inversion (Negative)**
  - **Restore Original**
- 🖱️ **Marquee Area Selection & Batch Actions**:
  - Drag a selection box over a whole line or paragraph to select all boxes instantly.
  - Delete or re-assign class for multiple selected boxes in 1 click.
- 🔍 **Class Review Mode**: Step through classes one by one (`A` / `D` keys) with class-specific filters and counter badges.
- 📦 **Standard YOLO Dataset Export**: Export with ready-to-train `data.yaml` and `train/val/test` splits or flat structures.
- 🔒 **100% Local & Private**: No cloud dependencies, no telemetry, zero data leaves your machine.

---

## 🚀 Quick Start

### 1. Requirements
- Python 3.9 or higher
- (Optional) NVIDIA GPU + CUDA for GPU-accelerated inference.

### 2. Installation
Clone this repository and install Python dependencies:
```bash
git clone https://github.com/your-username/universal-yolo-annotation-studio.git
cd universal-yolo-annotation-studio
pip install -r backend/requirements.txt
```

### 3. Launch Studio

#### On Windows:
Double-click `run.bat` or run:
```cmd
run.bat
```

#### On Linux / macOS / Windows Terminal:
```bash
python run.py
```
Open your browser at **`http://127.0.0.1:8000`**.

---

## 📖 How to Use

### 1. Prepare your `classes.txt`
Create a text file containing one class label per line. For example:
```text
# classes.txt
header
paragraph
character
vowel_mark
punctuation
signature
```

### 2. Open an Image Folder
1. Click **Open Folder** in the top navigation bar.
2. Enter the path to your folder containing images.
3. (Optional) Provide the path to your `classes.txt` and your YOLO model (`.pt`).
4. Click **Open & Initialize**.

### 3. Pre-Annotate with YOLO
- Click **Auto-Label** to pre-annotate the current page.
- Or click **Batch Auto-Label All Images** in the sidebar to process the whole dataset at once.

### 4. Review & Refine
- **Add Bounding Box**: Press `R`, then click and drag on the image.
- **Select / Move**: Press `V`, click on a box or drag a selection box over a whole line.
- **Delete**: Press `Delete` or `Backspace`.
- **Undo / Redo**: Press `Ctrl + Z` / `Ctrl + Y`.
- **Pan / Zoom**: Hold `Space` + Drag to pan, or use mouse scroll wheel to zoom.
- **Crop**: Press `C`, adjust crop rectangle, and click **Apply Crop**.

### 5. Export Dataset
1. Click the **Export (Download icon)** button in the header.
2. Choose **Train / Val / Test** split or **Flat Export**.
3. The dataset is exported with normalized YOLO coordinates and a ready-to-train `data.yaml`.

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `V` | **Select Tool** (Click to select, drag area for multi-selection) |
| `R` | **Add Box Tool** (Draw new bounding box) |
| `H` / `Space + Drag` | **Pan Canvas** |
| `C` | **Crop Tool** (Interactive image cropping) |
| `Delete` / `Backspace` | **Delete Selected Box(es)** |
| `Ctrl + Z` | **Undo** |
| `Ctrl + Y` | **Redo** |
| `A` / `D` | **Previous / Next Class** (in Class Review Mode) |
| `Mouse Wheel` | **Zoom In / Out** (Centered on cursor) |
| `F` | **Fit Image to Screen** |
| `Esc` | **Deselect All / Cancel Crop** |

---

## 🏗️ Project Architecture

```text
universal-yolo-annotation-studio/
├── backend/
│   ├── app/
│   │   ├── config.py             # Settings & path resolution
│   │   ├── models.py             # Dynamic Class Registry & HSV color generator
│   │   ├── schemas.py            # Pydantic data schemas
│   │   ├── utils/                # YOLO coordinate math & model validator
│   │   ├── services/             # CV filters, inference, project & export services
│   │   ├── routes/               # Clean REST API endpoints
│   │   └── main.py               # FastAPI server & static SPA distributor
│   ├── requirements.txt          # Python dependencies
│   └── run.py                    # Backend runner
├── frontend/                     # React 18 + Vite + Tailwind CSS
│   ├── dist/                     # Pre-compiled standalone bundle (Zero Node.js needed to run)
│   └── src/                      # Frontend source code
├── classes.example.txt           # Sample classes template
├── run.bat                       # 1-Click Windows starter
├── run.py                        # Cross-platform starter
└── README.md
```

---

## 📄 License
Distributed under the **MIT License**. See `LICENSE` for more information.
