# 🏷️ Universal YOLO Annotation Studio

<div align="center">

![Python](https://img.shields.io/badge/Python-3.9+-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Ultralytics](https://img.shields.io/badge/Ultralytics_YOLO-v8_/_v9_/_v10_/_v11-00FFFF?style=for-the-badge)
![Offline](https://img.shields.io/badge/100%25_Offline-Local_First-success?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)
[![Author](https://img.shields.io/badge/Author-Awab%20Al--Nozili%20(AWNO--1)-0078D4?style=for-the-badge&logo=github&logoColor=white)](https://github.com/AWNO-1)

**A high-performance, 100% offline, local-first annotation and AI pre-labeling studio built for document OCR, historical manuscripts, dense text, and custom YOLO object detection datasets.**


[English](#-english-documentation) • [دليل الاستخدام بالعربية](#-دليل-الاستخدام-بالعربية)

</div>

---

## 🌟 English Documentation

### 📌 Overview

**Universal YOLO Annotation Studio** is an offline, modern annotation platform designed from the ground up to eliminate the friction of annotating large image datasets. Whether you are working on **dense document OCR** (hundreds of letters, words, and diacritics per page) or **standard YOLO object detection**, this studio gives you the power of AI pre-annotation combined with intuitive manual editing shortcuts modeled after industry-standard design tools (Photoshop, Figma).

Everything runs locally on your machine with zero external cloud calls, zero subscriptions, and complete privacy.

---

### ✨ Key Features

- 🌐 **Universal Domain & Alphabet Support**: Define any custom classes in a simple `classes.txt` (Arabic, Thaana, Latin, Cyrillic, Chinese, Indic, or objects like cars, defect detection, medical imaging).
- 🤖 **YOLO AI Pre-Annotation**: Plug in any Ultralytics YOLO model (`.pt` file from YOLOv8, YOLOv9, YOLOv10, or YOLOv11) to pre-annotate images in milliseconds.
- ⚡ **Dense OCR Optimization (`max_det = 1500`)**: Engineered for dense documents with up to 1,500+ detected bounding boxes per page without artificial cutoff limits.
- ✋ **Seamless Hand / Pan Tool**:
  - **Hold `Spacebar` or `H`** while in any tool to temporarily pan the canvas, then release to immediately return to your previous tool.
  - **Right-Click Drag** or **Middle-Click Drag** to pan instantly without touching the keyboard.
- 🔍 **Full Keyboard & Mouse Zoom Suite**:
  - `+` or `=` (or `Ctrl + +`): Zoom in towards viewport center.
  - `-` or `_` (or `Ctrl + -`): Zoom out.
  - `0` or `F`: Fit image to screen.
  - `1`: 100% actual size.
  - **Mouse Wheel**: Smooth zoom centered directly at cursor location.
  - **Double Click**: Quick zoom into any region; `Shift + Double Click` to zoom out.
- 🔄 **Image Rotation with BBox Transformation**:
  - Rotate 90° Clockwise or 90° Counter-Clockwise.
  - Automatically recalculates and rotates all existing bounding box coordinates mathematically to match the new image orientation.
  - Preserves original image backups safely.
- ✂️ **Coordinate-Preserving Crop Mode**: Crop away scanner borders or dark margins. All existing annotations automatically shift and stay in sync.
- 🎨 **Image Enhancement Suite**: Built-in OpenCV filters for difficult or faded documents:
  - **Auto Enhance** (CLAHE in LAB color space + Unsharp Sharpening)
  - **Adaptive Contrast (CLAHE)**
  - **Otsu Binarization / Thresholding**
  - **Detail Sharpening**
  - **Noise Reduction (Denoise)**
  - **Negative / Color Inversion**
- 🖱️ **Marquee Area Selection & Multi-Box Editing**:
  - Drag an area with the Select tool (`V`) to select dozens of boxes at once.
  - Change classes or delete multiple boxes in one click.
- 🔍 **Class Stepper Review Mode**: Cycle through classes one by one (`A` / `D`) to inspect and audit detections class by class.
- 📊 **Real-time Box Counter**: Live indicator of boxes in the current image, selected count, and total project boxes.
- 🗑️ **Safe Deletion Tools**: Delete individual images or entire projects with confirmation dialogs.
- 📦 **Standard YOLO Export**: Ready-to-train YOLO format with normalized coordinates, train/val/test splits, and an auto-generated `data.yaml`.
- 🚀 **Zero Node.js Required for Users**: The web UI is pre-compiled into `frontend/dist` and statically served by FastAPI. You only need Python!

---

### 🚀 Quick Start Guide

#### Prerequisites
- **Python 3.9** or higher installed.
- *(Optional)* NVIDIA GPU + CUDA drivers for fast YOLO GPU inference (CPU mode is fully supported out of the box).

#### 1. Clone the Repository
```bash
git clone https://github.com/AWNO-1/Universal_Annotation_Studio.git
cd Universal_Annotation_Studio
```

#### 2. Install Python Dependencies
```bash
pip install -r backend/requirements.txt
```

#### 3. Launch the Studio

##### On Windows:
Double-click `run.bat` or run in PowerShell / Command Prompt:
```cmd
run.bat
```

##### On Linux / macOS / Terminal:
```bash
python run.py
```

Open your browser and navigate to:
👉 **`http://127.0.0.1:8000`**

---

### 📖 Step-by-Step Usage Guide

```mermaid
graph LR
    A[Launch Studio] --> B[Open / Create Project]
    B --> C[Set Classes.txt]
    C --> D[Load YOLO Model .pt]
    D --> E[Auto-Label or Manual Draw]
    E --> F[Audit & Refine]
    F --> G[Export Dataset data.yaml]
```

#### Step 1: Open or Create a Project
1. When you launch the studio, you will see the **Home Screen**.
2. Click **Create / Open Project**.
3. Fill in the paths:
   - **Project Name**: Choose any name you like.
   - **Images Folder**: Path to the folder containing your JPG, PNG, WEBP, or TIFF images.
   - **Classes File (`classes.txt`)**: Text file containing class labels (one per line).
   - *(Optional)* **YOLO Model Path**: Path to your trained `.pt` model file (e.g. `best.pt`).
4. Click **Open & Initialize**.

> 💡 **Tip**: You can also open existing projects created in earlier sessions or from other directories by providing their direct folder path.

#### Step 2: Annotating & Editing
- **Draw Box**: Press `R`, click and drag on the canvas to draw a bounding box.
- **Select / Move**: Press `V`, click on a box to select, move, or resize using handles.
- **Multi-Select**: While in Select mode (`V`), click and drag a rectangle over multiple boxes (Marquee Selection) to select them all.
- **Change Class**: Click a class from the right-hand panel to assign it to selected boxes.
- **Delete Box**: Press `Delete` or `Backspace` to remove selected boxes.

#### Step 3: AI Auto-Labeling
- **Single Page**: Click **Auto-Label** in the header or toolbar. The connected YOLO model will detect objects on the current image. Existing human annotations are preserved by default!
- **Batch Dataset**: Click **Batch Auto-Label** in the sidebar to automatically label all unreviewed images in the project sequentially.

#### Step 4: Canvas Navigation
- **Pan / Move**:
  - Hold `Space` or `H` and drag with the left mouse button.
  - Or drag with the **Right Mouse Button** or **Middle Mouse Button** directly.
- **Zoom**:
  - Scroll the mouse wheel.
  - Or press `+` / `-` on your keyboard.
  - Press `0` or `F` to fit the image to the screen.

#### Step 5: Image Adjustments & Rotation
- **Rotate Image**: In the toolbar, click **↶ 90°** or **↷ 90°** to correct sideways images. All bounding boxes will automatically rotate with the image!
- **Crop**: Press `C`, adjust the crop rectangle to remove margins, and click **Apply Crop**.
- **Enhance**: Open the **Enhance** menu in the toolbar to apply CLAHE, sharpen, or Otsu binarization to read faint handwriting.

#### Step 6: Export Your Dataset
1. Click the **Export (Download icon)** button in the top navigation bar.
2. Select your export format:
   - **Train / Val / Test Split** (e.g., 70% / 20% / 10%).
   - **Flat Export** (all images and labels in a single directory).
3. The studio exports normalized YOLO format text files (`<image>.txt`) with an auto-generated `data.yaml` ready for Ultralytics YOLO training:
```bash
yolo detect train data=/path/to/exported/data.yaml model=yolov8n.pt epochs=100
```

---

### ⌨️ Comprehensive Keyboard Shortcuts Cheat Sheet

| Shortcut | Action | Description |
| :--- | :--- | :--- |
| **`V`** | **Select Tool** | Click a box to edit; drag an area to select multiple boxes |
| **`R`** | **Add Box Tool** | Click and drag on canvas to draw a new bounding box |
| **`Hold Space` / `Hold H`** | **Temporary Hand / Pan** | Temporarily switch to hand mode while holding key, release to resume previous tool |
| **`Right-Click Drag`** | **Quick Pan** | Drag anywhere with right mouse button to move canvas |
| **`Middle-Click Drag`** | **Quick Pan** | Drag with mouse wheel click to move canvas |
| **`+` / `=` / `Ctrl + +`** | **Zoom In** | Zoom in towards viewport center (+20%) |
| **`-` / `_` / `Ctrl + -`** | **Zoom Out** | Zoom out (-20%) |
| **`0` / `F`** | **Fit Screen** | Fit image perfectly inside the viewport |
| **`1`** | **100% Zoom** | Reset zoom to 100% actual image pixels |
| **`Mouse Wheel`** | **Zoom at Cursor** | Smooth zoom in / out centered directly at cursor |
| **`Double Click`** | **Zoom In** | Quick zoom at clicked point (`Shift + Double Click` to zoom out) |
| **`C`** | **Crop Tool** | Interactive crop mode to trim image borders |
| **`Delete` / `Backspace`** | **Delete Selected** | Delete currently selected box(es) |
| **`Ctrl + Z`** | **Undo** | Undo last annotation change |
| **`Ctrl + Y`** | **Redo** | Redo previously undone action |
| **`A` / `D`** | **Class Stepper** | Move to Previous / Next class in Class Review Mode |
| **`Esc`** | **Deselect / Cancel** | Deselect active boxes or cancel active crop mode |

---

### 🏗️ Codebase & Architecture

```text
Universal_Annotation_Studio/
├── backend/
│   ├── app/
│   │   ├── config.py                 # Application settings & directory resolution
│   │   ├── models.py                 # Dynamic Class Registry & HSV color generation
│   │   ├── schemas.py                # Pydantic request & response schemas
│   │   ├── utils/
│   │   │   ├── coordinates.py        # YOLO bbox math & rotation transformation
│   │   │   └── model_validator.py    # YOLO .pt architecture validation
│   │   ├── services/
│   │   │   ├── project_service.py    # Project IO, disk scanning & deletion
│   │   │   ├── image_service.py      # Image loading, rotation & CV enhancements
│   │   │   ├── annotation_service.py # YOLO label reading, writing & bbox rotation
│   │   │   ├── inference_service.py  # Ultralytics YOLO inference (max_det=1500)
│   │   │   └── export_service.py     # Dataset splits & data.yaml generation
│   │   ├── routes/                   # Clean REST API endpoints (FastAPI)
│   │   └── main.py                   # FastAPI app & static file distributor
│   ├── requirements.txt              # Backend dependencies
│   └── run.py                        # Backend runner
├── frontend/                         # React 18 + Vite + Tailwind CSS
│   ├── dist/                         # Pre-built production bundle (served by backend)
│   └── src/
│       ├── components/               # Header, Toolbar, Canvas, ImageList, etc.
│       ├── services/api.js           # Frontend REST API client
│       └── store/AnnotationContext.jsx # Central state management & undo/redo
├── classes.example.txt               # Sample classes file
├── run.bat                           # 1-Click Windows launcher
├── run.py                            # Cross-platform runner
├── LICENSE                           # MIT License
└── README.md
```

---

## 👤 Author & Credits

**Universal YOLO Annotation Studio** was conceptualized, designed, and developed by:

- **Lead Developer & Creator**: **Awab Al-Nozili (أواب النزيلي)**
- **GitHub**: [@AWNO-1](https://github.com/AWNO-1)
- **Repository**: [https://github.com/AWNO-1/Universal_Annotation_Studio](https://github.com/AWNO-1/Universal_Annotation_Studio)

### 📄 Copyright
Copyright © 2026 **Awab Al-Nozili (أواب النزيلي)**. All rights reserved.  
This project is open-source under the [MIT License](LICENSE).

---

<br>


## 🌍 دليل الاستخدام بالعربية

<div dir="rtl">

### 📌 نظرة عامة
**استوديو التوسيم الشامل (Universal YOLO Annotation Studio)** هو تطبيق محلي متكامل (يعمل بنسبة 100% دون إنترنت) صُمم خصيصاً لتسهيل وتسريع عمليات توسيم الصور وتجهيز بيانات تدريب موديلات YOLO ومشاريع التعرف الضوئي على الحروف (OCR) والمخطوطات القديمة.

يجمع الاستوديو بين **التوسيم التلقائي الذكي بالذكاء الاصطناعي** و**أدوات التحرير اليدوي السريعة** المستوحاة من أشهر برامج التصميم العالمية (مثل Photoshop و Figma).

---

### ✨ أبرز المميزات

1. **شامل لأي لغة أو مجال**: يدعم أي أبجدية أو تصنيف (عربي، ثانا، لاتيني، كيريلي، صيني) أو مجالات كشف الكائنات العامة (مركبات، فحص عيوب صناعية، صور طبية) عبر ملف `classes.txt` بسيط.
2. **توسيم تلقائي ذكي بموديلات YOLO**: إمكانية ربط أي موديل مدرب مسبقاً (`.pt` من YOLOv8 أو v9 أو v10 أو v11) لتوسيم مئات العناصر بضغطة زر واحدة.
3. **دعم الوثائق والمخطوطات عالية الكثافة (`max_det = 1500`)**: مهيأ للتعامل مع صفحات الكتب والمخطوطات المليئة بالحروف والتشكيل دون قص النتائج أو حدود مصطنعة.
4. **أداة يد احترافية وسلسة (Hand / Pan)**:
   - **اضغط مطولاً على مسطرة المسافة (`Space`) أو حرف (`H`)** وأنت في أي أداة لتحريك الصفحة بحرية، وبمجرد رفع إصبعك تعود لأداتك السابقة فوراً!
   - إمكانية التحريك المباشر عبر **السحب بالزر الأيمن للماوس** أو **زر عجلة الماوس الأوسط**.
5. **حزمة اختصارات تكبير وتصغير كاملة (Zoom)**:
   - `+` أو `=` للتكبير.
   - `-` أو `_` للتصغير.
   - `0` أو `F` لملائمة الصفحة مع الشاشة بالكامل.
   - `1` لعرض الحجم الطبيعي 100%.
   - **عجلة الماوس**: تقريب وتصغير سلس موجه نحو مكان مؤشر الفأرة بدقة.
   - **النقر المزدوج (Double Click)**: تكبير سريع لمنطقة النقر، و `Shift + Double Click` للتصغير.
6. **دوران الصورة مع تحويل رياضي تلقائي للإحداثيات**:
   - إمكانية تدوير الصورة 90 درجة مع وبدون عقارب الساعة.
   - يقوم الاستوديو بإعادة حساب إحداثيات كافة المربعات السابقة رياضياً لتطابق الدوران الجديد دون فقدان أي توسيم.
7. **قص الصور مع الحفاظ على الإحداثيات (Crop)**: التخلص من هوامش الماسح الضوئي مع إزاحة المربعات تلقائياً.
8. **فلاتر تحسين الصور والمخطوطات**: تحسين التباين التكيفي (CLAHE)، الثنائية (Otsu Binarization)، زيادة الحدة، وتقليل الضوضاء.
9. **تحديد متعدد بالمستطيل (Marquee Selection)**: سحب مستطيل فوق سطر أو فقرة كاملة لتحديد عشرات الصناديق في لحظة وتعديل صنفها أو حذفها دفعة واحدة.
10. **تصدير قياسي بصيغة YOLO**: جاهز للتدريب المباشر مع تقسيم البيانات (تدريب/تحقق/اختبار) وتوليد ملف `data.yaml` تلقائياً.
11. **لا يتطلب Node.js للمستخدم**: واجهة الويب مدمجة ومبنية مسبقاً، كل ما تحتاجه هو لغة Python فقط!

---

### 🚀 خطوات التثبيت والتشغيل السريع

#### المتطلبات الأساسية
- تثبيت **Python 3.9** أو أحدث.
- (اختياري) بطاقة شاشة NVIDIA تدعم CUDA لتسريع الاستدلال، ويعمل بكفاءة تامة على المعالج (CPU).

#### 1. تنزيل المستودع (Clone)
```bash
git clone https://github.com/AWNO-1/Universal_Annotation_Studio.git
cd Universal_Annotation_Studio
```

#### 2. تثبيت المكتبات المطلوبة
```bash
pip install -r backend/requirements.txt
```

#### 3. تشغيل الاستوديو
- **على نظام ويندوز (Windows)**: انقر مرتين على الملف `run.bat` أو نفذ في الطرفية:
```cmd
run.bat
```
- **على أنظمة لينكس أو ماك (Linux / macOS)**:
```bash
python run.py
```

افتح المتصفح على الرابط:
👉 **`http://127.0.0.1:8000`**

---

### ⌨️ جدول أهم اختصارات لوحة المفاتيح

| الاختصار | الوظيفة | الوصف |
| :--- | :--- | :--- |
| **`V`** | **أداة التحديد (Select)** | النقر لتحديد مربع، أو السحب لتحديد عدة مربعات معاً |
| **`R`** | **أداة رسم المربعات (Add Box)** | النقر والسحب لرسم مربع جديد |
| **الضغط المطول على `Space` أو `H`** | **أداة اليد المؤقتة (Hand / Pan)** | التحريك المؤقت للصفحة والعودة للأداة السابقة فور الإفلات |
| **السحب بالزر الأيمن للماوس** | **تحريك الصفحة (Pan)** | سحب الصفحة بالماوس مباشرة دون كيبورد |
| **`+` / `=` / `Ctrl + +`** | **تكبير (Zoom In)** | تكبير الصورة نحو مركز الشاشة |
| **`-` / `_` / `Ctrl + -`** | **تصغير (Zoom Out)** | تصغير الصورة |
| **`0` أو حرف `F`** | **ملائمة الشاشة (Fit Screen)** | عرض الصفحة كاملة في الشاشة |
| **`1`** | **100% Zoom** | عرض بالحجم الفعلي للصورة |
| **عجلة الماوس** | **تقريب نحو المؤشر** | تقريب وتصغير سلس مباشر عند مؤشر الفأرة |
| **نقر مزدوج (Double Click)** | **تكبير سريع** | تكبير نحو المنطقة المنقورة (`Shift + Double Click` للتصغير) |
| **`C`** | **أداة القص (Crop)** | اقتصاص هوامش الصورة مع الحفاظ على التوسيمات |
| **`Delete` أو `Backspace`** | **حذف المربعات** | حذف كافة المربعات المحددة حالياً |
| **`Ctrl + Z`** | **تراجع (Undo)** | التراجع عن آخر تعديل |
| **`Ctrl + Y`** | **إعادة (Redo)** | إعادة تطبيق التعديل المتراجع عنه |
| **`A` / `D`** | **مراجعة الأصناف** | الانتقال بين الأصناف لمراجعتها صنفاً صنفاً |
| **`Esc`** | **إلغاء التحديد** | إلغاء تحديد المربعات أو إلغاء وضع القص |

---

### 👤 المؤلف وحقوق الملكية

تم تطوير وتصميم **استوديو التوسيم الشامل (Universal YOLO Annotation Studio)** بواسطة:

- **المطور والمؤلف**: **أواب النزيلي (Awab Al-Nozili)**
- **حساب جيتهوب (GitHub)**: [@AWNO-1](https://github.com/AWNO-1)
- **المستودع الرسمي**: [https://github.com/AWNO-1/Universal_Annotation_Studio](https://github.com/AWNO-1/Universal_Annotation_Studio)

#### 📄 الحقوق والرخصة:
جميع الحقوق محفوظة © 2026 **أواب النزيلي (Awab Al-Nozili)**.  
هذا المشروع مفتوح المصدر ومتاح للجميع تحت ترخيص **[MIT License](LICENSE)**.

</div>

---

## 📄 License
This project is licensed under the **MIT License**. See [LICENSE](LICENSE) for details.

---

<div align="center">
Designed & Developed with ❤️ by <b><a href="https://github.com/AWNO-1">Awab Al-Nozili (أواب النزيلي)</a></b>
<br>
Made for Researchers, Historians, and Computer Vision Engineers.
</div>

