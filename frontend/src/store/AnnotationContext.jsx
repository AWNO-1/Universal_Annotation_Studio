import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { api } from '../services/api';
import { getClassColor } from '../utils/colors';

const AnnotationContext = createContext();

export function AnnotationProvider({ children }) {
  // Project & Images State
  const [project, setProject] = useState(null);
  const [images, setImages] = useState([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const currentImage = images[currentImageIndex] || null;
  const [imageTimestamp, setImageTimestamp] = useState(Date.now());
  const [loading, setLoading] = useState(false);

  // Dynamic Classes
  const [classes, setClasses] = useState([]);
  const [activeClassId, setActiveClassId] = useState(0);
  const [isClassReviewMode, setIsClassReviewMode] = useState(false);
  const [selectedClasses, setSelectedClasses] = useState(new Set()); // Empty = ALL
  const [reviewedClasses, setReviewedClasses] = useState([]);

  // Model & Validation State
  const [modelStatus, setModelStatus] = useState(null);

  // Annotations & History State
  const [annotations, setAnnotations] = useState([]);
  const [selectedBoxIds, setSelectedBoxIds] = useState(new Set());
  const selectedBoxId = selectedBoxIds.size === 1 ? Array.from(selectedBoxIds)[0] : (selectedBoxIds.size > 1 ? Array.from(selectedBoxIds)[0] : null);
  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [saveStatus, setSaveStatus] = useState('SAVED');

  // Tools & Viewport State
  const [activeTool, setActiveTool] = useState('select'); // 'select', 'add_box', 'pan'
  const [isCropMode, setIsCropMode] = useState(false);
  const [cropRect, setCropRect] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [viewAdjustments, setViewAdjustments] = useState({ brightness: 100, contrast: 100 });
  
  // Filtering & Smart Review
  const [confidenceThreshold, setConfidenceThreshold] = useState(0.35);
  const [sourceFilter, setSourceFilter] = useState('ALL');

  // Modals
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isBackupOpen, setIsBackupOpen] = useState(false);
  const [isOpenFolderOpen, setIsOpenFolderOpen] = useState(false);
  const [batchProgress, setBatchProgress] = useState({ running: false, current: 0, total: 0, currentFilename: '' });

  // Auto-save debounce timer
  const autoSaveTimerRef = useRef(null);
  const annotationsRef = useRef(annotations);
  const currentImageRef = useRef(currentImage);
  const saveStatusRef = useRef(saveStatus);
  const reviewedClassesRef = useRef(reviewedClasses);

  annotationsRef.current = annotations;
  currentImageRef.current = currentImage;
  saveStatusRef.current = saveStatus;
  reviewedClassesRef.current = reviewedClasses;

  // Initial Load: Check Model Status and active project
  useEffect(() => {
    checkModelStatus();
    loadCurrentProject();
  }, []);

  const checkModelStatus = async () => {
    try {
      const status = await api.getModelStatus();
      setModelStatus(status);
      return status;
    } catch (err) {
      console.error("Failed to fetch model status", err);
    }
  };

  const loadCurrentProject = async () => {
    try {
      setLoading(true);
      const proj = await api.getCurrentProject();
      if (proj && proj.active) {
        setProject(proj);
        setImages(proj.images || []);
        if (proj.classes && proj.classes.length > 0) {
          setClasses(proj.classes);
          setActiveClassId(0);
        }
        if (proj.images && proj.images.length > 0) {
          selectImage(0, proj.images);
        }
      }
    } catch (err) {
      console.error("Failed to load active project", err);
    } finally {
      setLoading(false);
    }
  };

  const getClassById = (id) => {
    if (classes && classes[id]) {
      return classes[id];
    }
    return {
      id: id,
      name: `class_${id}`,
      character: String(id),
      color: getClassColor(id, classes),
      type: 'custom'
    };
  };

  const selectImage = async (index, imageList = images) => {
    if (saveStatusRef.current === 'UNSAVED' && currentImageRef.current) {
      await saveCurrentAnnotations();
    }

    if (index < 0 || index >= imageList.length) return;

    setCurrentImageIndex(index);
    const targetImage = imageList[index];
    setSelectedBoxIds(new Set());
    setUndoStack([]);
    setRedoStack([]);
    setIsCropMode(false);
    setCropRect(null);

    try {
      const data = await api.getAnnotations(targetImage.id);
      setAnnotations(data.annotations || []);
      setReviewedClasses(data.reviewed_classes || []);
      setSaveStatus('SAVED');
      setImageTimestamp(Date.now());
    } catch (err) {
      console.error("Failed to load annotations for image", err);
      setAnnotations([]);
      setReviewedClasses([]);
      setSaveStatus('SAVED');
    }
  };

  const nextImage = () => {
    if (currentImageIndex < images.length - 1) {
      selectImage(currentImageIndex + 1);
    }
  };

  const prevImage = () => {
    if (currentImageIndex > 0) {
      selectImage(currentImageIndex - 1);
    }
  };

  // Class selection and navigation
  const nextClass = () => {
    if (classes.length === 0) return;
    const nextId = (activeClassId + 1) % classes.length;
    setActiveClassId(nextId);
  };

  const prevClass = () => {
    if (classes.length === 0) return;
    const prevId = (activeClassId - 1 + classes.length) % classes.length;
    setActiveClassId(prevId);
  };

  const toggleClassFilter = (classId) => {
    setSelectedClasses(prev => {
      const next = new Set(prev);
      if (next.has(classId)) {
        next.delete(classId);
      } else {
        next.add(classId);
      }
      return next;
    });
  };

  const setSingleClassFilter = (classId) => {
    setSelectedClasses(new Set([classId]));
    setActiveClassId(classId);
  };

  const clearClassFilter = () => {
    setSelectedClasses(new Set());
  };

  const setSelectedBoxId = (id) => {
    if (!id) {
      setSelectedBoxIds(new Set());
    } else {
      setSelectedBoxIds(new Set([id]));
    }
  };

  const toggleBoxSelection = (id) => {
    setSelectedBoxIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // History Helper
  const pushUndo = (currentAnns) => {
    setUndoStack(prev => [...prev.slice(-40), JSON.parse(JSON.stringify(currentAnns))]);
    setRedoStack([]);
  };

  // Annotations CRUD
  const addAnnotation = (boxCoords) => {
    pushUndo(annotations);
    const classInfo = getClassById(activeClassId);
    const newBox = {
      id: Math.random().toString(36).substring(2, 10),
      class_id: activeClassId,
      class_name: classInfo.name,
      character: classInfo.character,
      confidence: 1.0,
      x1: Math.min(boxCoords.x1, boxCoords.x2),
      y1: Math.min(boxCoords.y1, boxCoords.y2),
      x2: Math.max(boxCoords.x1, boxCoords.x2),
      y2: Math.max(boxCoords.y1, boxCoords.y2),
      source: 'HUMAN',
      visible: true,
      created_at: new Date().toISOString(),
    };

    setAnnotations(prev => [...prev, newBox]);
    setSelectedBoxIds(new Set([newBox.id]));
    setSaveStatus('UNSAVED');
    scheduleAutoSave();
  };

  const updateAnnotation = (id, changes) => {
    pushUndo(annotations);
    setAnnotations(prev => prev.map(ann => {
      if (ann.id === id) {
        const updated = { ...ann, ...changes, source: ann.source === 'AUTO' ? 'EDITED' : ann.source };
        if (changes.class_id !== undefined) {
          const info = getClassById(changes.class_id);
          updated.class_id = changes.class_id;
          updated.class_name = info.name;
          updated.character = info.character;
        }
        return updated;
      }
      return ann;
    }));
    setSaveStatus('UNSAVED');
    scheduleAutoSave();
  };

  const deleteAnnotation = (target = null) => {
    pushUndo(annotations);
    let idsToDelete = new Set();
    
    if (typeof target === 'string') {
      if (selectedBoxIds.has(target) && selectedBoxIds.size > 1) {
        idsToDelete = new Set(selectedBoxIds);
      } else {
        idsToDelete = new Set([target]);
      }
    } else if (target instanceof Set || Array.isArray(target)) {
      idsToDelete = new Set(target);
    } else if (selectedBoxIds.size > 0) {
      idsToDelete = new Set(selectedBoxIds);
    }

    setAnnotations(prev => prev.filter(ann => !idsToDelete.has(ann.id)));
    setSelectedBoxIds(new Set());
    setSaveStatus('UNSAVED');
    scheduleAutoSave();
  };

  const deleteSelectedAnnotations = () => {
    if (selectedBoxIds.size === 0) return;
    deleteAnnotation(selectedBoxIds);
  };

  const clearAutoAnnotations = () => {
    if (!currentImage) return;
    const remaining = annotations.filter(a => a.source !== 'AUTO');
    const autoCount = annotations.length - remaining.length;
    if (autoCount === 0) {
      alert("No automatic annotations to remove on this image.");
      return;
    }
    pushUndo(annotations);
    setAnnotations(remaining);
    setSelectedBoxIds(new Set());
    setSaveStatus('UNSAVED');
    scheduleAutoSave();
  };

  const clearAllAnnotations = () => {
    if (!currentImage || annotations.length === 0) return;
    if (!confirm(`Are you sure you want to clear all ${annotations.length} annotations for this image?`)) return;
    pushUndo(annotations);
    setAnnotations([]);
    setSelectedBoxIds(new Set());
    setSaveStatus('UNSAVED');
    scheduleAutoSave();
  };

  const changeAnnotationClass = (id, newClassId) => {
    updateAnnotation(id, { class_id: newClassId });
  };

  // Undo / Redo
  const undo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack(prev => prev.slice(0, -1));
    setRedoStack(prev => [...prev, annotations]);
    setAnnotations(previous);
    setSaveStatus('UNSAVED');
    scheduleAutoSave();
  };

  const redo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack(prev => prev.slice(0, -1));
    setUndoStack(prev => [...prev, annotations]);
    setAnnotations(next);
    setSaveStatus('UNSAVED');
    scheduleAutoSave();
  };

  // Image Enhancement
  const enhanceImage = async (mode = 'auto') => {
    if (!currentImage) return;
    try {
      setLoading(true);
      await api.enhanceImage(currentImage.id, mode);
      setImageTimestamp(Date.now());
    } catch (err) {
      alert(`Enhancement failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const resetImageToOriginal = async () => {
    if (!currentImage) return;
    try {
      setLoading(true);
      await api.resetImage(currentImage.id);
      setImageTimestamp(Date.now());
    } catch (err) {
      alert(`Reset failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Crop Mode Actions
  const startCropMode = () => {
    if (!currentImage) return;
    setIsCropMode(true);
    setCropRect({
      x1: Math.round(currentImage.width * 0.05),
      y1: Math.round(currentImage.height * 0.05),
      x2: Math.round(currentImage.width * 0.95),
      y2: Math.round(currentImage.height * 0.95),
    });
  };

  const cancelCropMode = () => {
    setIsCropMode(false);
    setCropRect(null);
  };

  const applyCrop = async () => {
    if (!currentImage || !cropRect) return;
    try {
      setLoading(true);
      const res = await api.cropImage(
        currentImage.id,
        cropRect.x1,
        cropRect.y1,
        cropRect.x2,
        cropRect.y2
      );

      setAnnotations(res.annotations || []);
      setImages(prev => prev.map(img => img.id === currentImage.id ? {
        ...img,
        width: res.width,
        height: res.height,
        annotation_count: res.annotation_count,
      } : img));

      setImageTimestamp(Date.now());
      setIsCropMode(false);
      setCropRect(null);
      setSaveStatus('SAVED');
    } catch (err) {
      alert(`Crop failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const rotateImage = async (angle = 90) => {
    if (!currentImage) return;
    try {

      setLoading(true);
      const res = await api.rotateImage(currentImage.id, angle);
      setAnnotations(res.annotations || []);
      setImages(prev => prev.map(img => img.id === currentImage.id ? {
        ...img,
        width: res.width,
        height: res.height,
        annotation_count: res.annotation_count,
      } : img));
      setImageTimestamp(Date.now());
      setSaveStatus('SAVED');
    } catch (err) {
      alert(`Rotation failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const deleteImage = async (imageId) => {
    if (!confirm("Are you sure you want to remove this image from the project?")) return;
    try {
      setLoading(true);
      await api.deleteImage(imageId);
      const remainingImages = images.filter(img => img.id !== imageId);
      setImages(remainingImages);
      if (currentImage && currentImage.id === imageId) {
        if (remainingImages.length > 0) {
          const nextIdx = Math.min(currentImageIndex, remainingImages.length - 1);
          selectImage(nextIdx, remainingImages);
        } else {
          setAnnotations([]);
          setSelectedBoxIds(new Set());
        }
      }
    } catch (err) {
      alert(`Failed to delete image: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const deleteProject = async (projectIdentifier) => {
    if (!confirm(`Are you sure you want to permanently delete project '${projectIdentifier}'?`)) return;
    try {
      setLoading(true);
      await api.deleteProject(projectIdentifier);
      if (project && (project.name === projectIdentifier || project.id === projectIdentifier || project.project_dir === projectIdentifier)) {
        await goToHome();
      }
    } catch (err) {
      alert(`Failed to delete project: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Save Annotations

  const saveCurrentAnnotations = async () => {
    if (!currentImageRef.current) return;
    try {
      setSaveStatus('SAVING');
      const res = await api.saveAnnotations(
        currentImageRef.current.id,
        annotationsRef.current,
        undefined,
        reviewedClassesRef.current
      );

      setSaveStatus('SAVED');
      setImages(prev => prev.map(img => img.id === currentImageRef.current.id ? {
        ...img,
        status: res.status,
        annotation_count: res.annotation_count,
      } : img));
    } catch (err) {
      console.error("Auto-save failed:", err);
      setSaveStatus('UNSAVED');
    }
  };

  const scheduleAutoSave = () => {
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(() => {
      saveCurrentAnnotations();
    }, 600);
  };

  // Auto Label Single Image
  const runAutoLabelActive = async () => {
    if (!currentImage) return;
    if (modelStatus?.is_blocked) {
      alert("Auto Label is blocked: Model validation failed. Please check Model Settings.");
      return;
    }

    try {
      setLoading(true);
      pushUndo(annotations);
      const res = await api.runAutoLabelSingle(currentImage.id, {
        conf: confidenceThreshold,
        imgsz: 1024,
        max_det: 1500,
        iou: 0.45,
        preserve_human: true,
      });

      setAnnotations(res.data.annotations || []);
      setSaveStatus('SAVED');
      
      setImages(prev => prev.map(img => img.id === currentImage.id ? {
        ...img,
        status: res.data.status,
        annotation_count: res.data.annotation_count,
      } : img));

      const updatedProj = await api.getCurrentProject();
      if (updatedProj && updatedProj.active) setProject(updatedProj);
    } catch (err) {
      alert(`Auto-label failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Auto Label All Images
  const runAutoLabelAll = async () => {
    if (modelStatus?.is_blocked) {
      alert("Auto Label is blocked: Model validation failed.");
      return;
    }

    try {
      setBatchProgress({ running: true, current: 0, total: images.length, currentFilename: 'Starting batch...' });
      const res = await api.runAutoLabelBatch({
        skip_reviewed: true,
        conf: confidenceThreshold,
        imgsz: 1024,
        max_det: 1500,
        iou: 0.45
      });


      setBatchProgress({ running: false, current: res.processed_count, total: images.length, currentFilename: 'Done' });
      await loadCurrentProject();
    } catch (err) {
      alert(`Batch Auto-Label failed: ${err.message}`);
      setBatchProgress({ running: false, current: 0, total: 0, currentFilename: '' });
    }
  };

  // Mark Current Image Reviewed
  const markImageReviewed = async () => {
    if (!currentImage) return;
    try {
      const res = await api.updateImageStatus(currentImage.id, 'REVIEWED', reviewedClasses);
      setImages(prev => prev.map(img => img.id === currentImage.id ? { ...img, status: 'REVIEWED' } : img));
      nextImage();
    } catch (err) {
      alert(`Failed to mark image reviewed: ${err.message}`);
    }
  };

  const toggleReviewedClass = async (classId) => {
    const nextSet = new Set(reviewedClasses);
    if (nextSet.has(classId)) {
      nextSet.delete(classId);
    } else {
      nextSet.add(classId);
    }
    const newArr = Array.from(nextSet);
    setReviewedClasses(newArr);
    if (currentImage) {
      await api.updateImageStatus(currentImage.id, undefined, newArr);
    }
  };

  const goToHome = async () => {
    if (saveStatusRef.current === 'UNSAVED' && currentImageRef.current) {
      await saveCurrentAnnotations();
    }
    setProject(null);
    setImages([]);
    setAnnotations([]);
    setSelectedBoxIds(new Set());
  };

  const openFolder = async (folderPath, projName, classesPath, modelPath) => {
    try {
      setLoading(true);
      const proj = await api.openFolder(folderPath, projName, classesPath, modelPath);
      setProject(proj);
      setImages(proj.images || []);
      if (proj.classes && proj.classes.length > 0) {
        setClasses(proj.classes);
        setActiveClassId(0);
      }
      if (proj.images && proj.images.length > 0) {
        selectImage(0, proj.images);
      }
      await checkModelStatus();
      setIsOpenFolderOpen(false);
    } catch (err) {
      alert(`Failed to open folder: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnnotationContext.Provider
      value={{
        project,
        setProject,
        goToHome,
        images,
        setImages,

        currentImage,
        currentImageIndex,
        imageTimestamp,
        loading,
        setLoading,
        classes,
        setClasses,
        getClassById,
        activeClassId,
        setActiveClassId,
        isClassReviewMode,
        setIsClassReviewMode,
        selectedClasses,
        reviewedClasses,
        modelStatus,
        checkModelStatus,
        annotations,
        selectedBoxId,
        setSelectedBoxId,
        selectedBoxIds,
        setSelectedBoxIds,
        toggleBoxSelection,
        deleteSelectedAnnotations,
        saveStatus,
        undoStack,
        redoStack,
        activeTool,
        setActiveTool,
        isCropMode,
        cropRect,
        setCropRect,
        startCropMode,
        cancelCropMode,
        applyCrop,
        rotateImage,
        deleteImage,
        deleteProject,
        enhanceImage,
        resetImageToOriginal,

        zoom,
        setZoom,
        pan,
        setPan,
        viewAdjustments,
        setViewAdjustments,
        confidenceThreshold,
        setConfidenceThreshold,
        sourceFilter,
        setSourceFilter,
        isSettingsOpen,
        setIsSettingsOpen,
        isExportOpen,
        setIsExportOpen,
        isBackupOpen,
        setIsBackupOpen,
        isOpenFolderOpen,
        setIsOpenFolderOpen,
        batchProgress,
        selectImage,
        nextImage,
        prevImage,
        nextClass,
        prevClass,
        toggleClassFilter,
        setSingleClassFilter,
        clearClassFilter,
        addAnnotation,
        updateAnnotation,
        deleteAnnotation,
        clearAutoAnnotations,
        clearAllAnnotations,
        changeAnnotationClass,
        undo,
        redo,
        saveCurrentAnnotations,
        runAutoLabelActive,
        runAutoLabelAll,
        markImageReviewed,
        toggleReviewedClass,
        openFolder,
      }}
    >
      {children}
    </AnnotationContext.Provider>
  );
}

export function useAnnotation() {
  const context = useContext(AnnotationContext);
  if (!context) {
    throw new Error('useAnnotation must be used within an AnnotationProvider');
  }
  return context;
}
