import React, { useRef, useState, useEffect, useCallback } from 'react';
import { useAnnotation } from '../store/AnnotationContext';
import { getClassColor, hexToRgba } from '../utils/colors';
import { 
  screenToImageCoords, 
  imageToScreenCoords, 
  isPointInsideBox, 
  isBoxIntersectingRect,
  hitTestResizeHandle, 
  getBoxHandlePositions 
} from '../utils/coordinates';
import { Check, X, Crop as CropIcon, Trash2, Layers } from 'lucide-react';

export default function AnnotationCanvas() {
  const {
    currentImage,
    imageTimestamp,
    annotations,
    selectedBoxId,
    selectedBoxIds,
    setSelectedBoxId,
    setSelectedBoxIds,
    toggleBoxSelection,
    activeTool,
    setActiveTool,
    isCropMode,
    cropRect,
    setCropRect,
    cancelCropMode,
    applyCrop,
    addAnnotation,
    updateAnnotation,
    deleteAnnotation,
    deleteSelectedAnnotations,
    zoom,
    setZoom,
    pan,
    setPan,
    viewAdjustments,
    selectedClasses,
    confidenceThreshold,
    sourceFilter,
    activeClassId,
    classes,
    getClassById,
    isClassReviewMode,
    loading
  } = useAnnotation();

  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const imageObjRef = useRef(null);

  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawStart, setDrawStart] = useState(null);
  const [currentDrawRect, setCurrentDrawRect] = useState(null);
  const [isMarqueeSelecting, setIsMarqueeSelecting] = useState(false);
  const [marqueeStart, setMarqueeStart] = useState(null);
  const [currentMarqueeRect, setCurrentMarqueeRect] = useState(null);
  const [isDraggingBox, setIsDraggingBox] = useState(false);
  const [dragStartCoords, setDragStartCoords] = useState({ x: 0, y: 0 });
  const [activeResizeHandle, setActiveResizeHandle] = useState(null);
  const [isDraggingCrop, setIsDraggingCrop] = useState(false);
  const [cropResizeHandle, setCropResizeHandle] = useState(null);
  const [mouseImgCoords, setMouseImgCoords] = useState({ x: 0, y: 0 });
  const [isHandKeyHeld, setIsHandKeyHeld] = useState(false);
  const isHandKeyHeldRef = useRef(false);
  const isRightPanningRef = useRef(false);

  // Load image object whenever currentImage or imageTimestamp changes
  useEffect(() => {
    if (!currentImage) {
      imageObjRef.current = null;
      return;
    }

    const img = new Image();
    img.src = `/api/images/${currentImage.id}/raw?t=${imageTimestamp}`;
    img.onload = () => {
      imageObjRef.current = img;
      
      // Auto-fit image to container viewport on first load or when switching image
      if (containerRef.current) {
        const cw = containerRef.current.clientWidth;
        const ch = containerRef.current.clientHeight;
        const scaleW = (cw - 40) / img.width;
        const scaleH = (ch - 40) / img.height;
        const initialScale = Math.min(scaleW, scaleH, 1.0);
        
        setZoom(initialScale);
        setPan({
          x: Math.max(20, (cw - img.width * initialScale) / 2),
          y: Math.max(20, (ch - img.height * initialScale) / 2)
        });
      }
      renderCanvas();
    };
  }, [currentImage?.id, imageTimestamp]);

  const performZoom = useCallback((factor, centerX = null, centerY = null) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = centerX !== null ? centerX : rect.width / 2;
    const cy = centerY !== null ? centerY : rect.height / 2;

    setZoom(prevZoom => {
      const newZoom = Math.min(8.0, Math.max(0.15, prevZoom * factor));
      setPan(prevPan => ({
        x: cx - (cx - prevPan.x) * (newZoom / prevZoom),
        y: cy - (cy - prevPan.y) * (newZoom / prevZoom)
      }));
      return newZoom;
    });
  }, [setZoom, setPan]);

  const fitToScreen = useCallback(() => {
    if (!containerRef.current || !imageObjRef.current) return;
    const cw = containerRef.current.clientWidth;
    const ch = containerRef.current.clientHeight;
    const img = imageObjRef.current;
    const scaleW = (cw - 40) / img.width;
    const scaleH = (ch - 40) / img.height;
    const initialScale = Math.min(scaleW, scaleH, 1.0);
    setZoom(initialScale);
    setPan({
      x: Math.max(20, (cw - img.width * initialScale) / 2),
      y: Math.max(20, (ch - img.height * initialScale) / 2)
    });
  }, [setZoom, setPan]);

  const resetToActualSize = useCallback(() => {
    if (!containerRef.current || !imageObjRef.current) return;
    const cw = containerRef.current.clientWidth;
    const ch = containerRef.current.clientHeight;
    const img = imageObjRef.current;
    setZoom(1.0);
    setPan({
      x: Math.max(20, (cw - img.width) / 2),
      y: Math.max(20, (ch - img.height) / 2)
    });
  }, [setZoom, setPan]);

  // Keyboard shortcuts: Hand mode, Zoom (+, -, 0, 1, F), Delete key, and Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(e.target.tagName) || e.target.isContentEditable) {
        return;
      }

      // Zoom In: '+' or '=' or NumpadAdd (with or without Ctrl)
      if ((e.key === '+' || e.key === '=' || e.code === 'NumpadAdd') && !e.altKey) {
        e.preventDefault();
        performZoom(1.2);
        return;
      }

      // Zoom Out: '-' or '_' or NumpadSubtract (with or without Ctrl)
      if ((e.key === '-' || e.key === '_' || e.code === 'NumpadSubtract') && !e.altKey) {
        e.preventDefault();
        performZoom(0.83);
        return;
      }

      // Fit Screen: '0' or 'f' or 'F' or Numpad0
      if ((e.key === '0' || e.code === 'Numpad0' || e.key === 'f' || e.key === 'F') && !e.altKey) {
        e.preventDefault();
        fitToScreen();
        return;
      }

      // 100% Actual Size: '1' or Numpad1
      if ((e.key === '1' || e.code === 'Numpad1') && !e.altKey) {
        e.preventDefault();
        resetToActualSize();
        return;
      }

      // Spacebar or 'H' key held down activates temporary Hand / Pan mode
      if ((e.code === 'Space' || e.key === 'h' || e.key === 'H') && !isHandKeyHeldRef.current) {
        e.preventDefault();
        isHandKeyHeldRef.current = true;
        setIsHandKeyHeld(true);
      }

      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedBoxIds.size > 0 && !isCropMode) {
        e.preventDefault();
        deleteSelectedAnnotations();
      }
      if (e.key === 'Escape') {
        if (isCropMode) cancelCropMode();
        else setSelectedBoxIds(new Set());
      }
    };

    const handleKeyUp = (e) => {
      if (e.code === 'Space' || e.key === 'h' || e.key === 'H') {
        isHandKeyHeldRef.current = false;
        setIsHandKeyHeld(false);
        setIsPanning(false);
      }
    };

    const handleBlur = () => {
      isHandKeyHeldRef.current = false;
      setIsHandKeyHeld(false);
      setIsPanning(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [selectedBoxIds, deleteSelectedAnnotations, isCropMode, performZoom, fitToScreen, resetToActualSize]);



  // Filter visible annotations
  const visibleAnnotations = annotations.filter(ann => {
    if (selectedClasses.size > 0 && !selectedClasses.has(ann.class_id)) {
      return false;
    }

    if (sourceFilter === 'AUTO' && ann.source !== 'AUTO') return false;
    if (sourceFilter === 'HUMAN' && ann.source !== 'HUMAN') return false;
    if (sourceFilter === 'EDITED' && ann.source !== 'EDITED') return false;
    if (sourceFilter === 'LOW_CONF' && (ann.confidence === null || ann.confidence >= confidenceThreshold)) return false;

    if (ann.source === 'AUTO' && ann.confidence !== null && ann.confidence < confidenceThreshold) {
      return false;
    }

    return true;
  });

  // Render loop
  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (containerRef.current) {
      if (canvas.width !== containerRef.current.clientWidth || canvas.height !== containerRef.current.clientHeight) {
        canvas.width = containerRef.current.clientWidth;
        canvas.height = containerRef.current.clientHeight;
      }
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const img = imageObjRef.current;
    if (!img) {
      ctx.fillStyle = '#11141e';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#64748b';
      ctx.font = '14px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(currentImage ? 'Loading image...' : 'Select an image from the sidebar to begin', canvas.width / 2, canvas.height / 2);
      return;
    }

    // Apply viewport transformation
    ctx.save();
    ctx.translate(pan.x, pan.y);
    ctx.scale(zoom, zoom);

    // Apply brightness and contrast filters to the image
    ctx.filter = `brightness(${viewAdjustments.brightness}%) contrast(${viewAdjustments.contrast}%)`;
    ctx.drawImage(img, 0, 0);
    ctx.filter = 'none';

    // If NOT in crop mode, render Bounding Boxes
    if (!isCropMode) {
      visibleAnnotations.forEach(ann => {
        const isSelected = selectedBoxIds.has(ann.id);
        const classInfo = getClassById(ann.class_id);
        const color = getClassColor(ann.class_id, classes);
        
        const minX = Math.min(ann.x1, ann.x2);
        const minY = Math.min(ann.y1, ann.y2);
        const w = Math.abs(ann.x2 - ann.x1);
        const h = Math.abs(ann.y2 - ann.y1);

        // Fill
        ctx.fillStyle = hexToRgba(color, isSelected ? 0.40 : 0.15);
        ctx.fillRect(minX, minY, w, h);

        // Stroke
        ctx.strokeStyle = isSelected ? '#ffffff' : color;
        ctx.lineWidth = isSelected ? 2.5 / zoom : 1.5 / zoom;
        ctx.strokeRect(minX, minY, w, h);

        // Selected Glow
        if (isSelected) {
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.0 / zoom;
          ctx.strokeRect(minX - (1 / zoom), minY - (1 / zoom), w + (2 / zoom), h + (2 / zoom));
        }

        // Draw Tag Badge
        const badgeH = Math.max(16 / zoom, 14 / zoom);
        const fontSize = Math.max(11 / zoom, 9 / zoom);
        ctx.fillStyle = isSelected ? '#0284c7' : color;
        
        const badgeText = `${classInfo.character || classInfo.name} #${ann.class_id}`;
        ctx.font = `bold ${fontSize}px Inter, sans-serif`;
        const textMetrics = ctx.measureText(badgeText);
        const badgeW = textMetrics.width + (8 / zoom);

        ctx.fillRect(minX, minY - badgeH, badgeW, badgeH);

        ctx.fillStyle = '#ffffff';
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeText, minX + (4 / zoom), minY - (badgeH / 2));

        // Draw 8 resize handles ONLY if exactly 1 box is selected
        if (isSelected && selectedBoxIds.size === 1) {
          const handles = getBoxHandlePositions(ann);
          const handleRadius = 4 / zoom;
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.5 / zoom;

          Object.values(handles).forEach(pos => {
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, handleRadius, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          });
        }
      });

      // Draw active drawing box preview (Add Box tool)
      if (isDrawing && currentDrawRect) {
        const activeColor = getClassColor(activeClassId, classes);
        const minX = Math.min(currentDrawRect.x1, currentDrawRect.x2);
        const minY = Math.min(currentDrawRect.y1, currentDrawRect.y2);
        const w = Math.abs(currentDrawRect.x2 - currentDrawRect.x1);
        const h = Math.abs(currentDrawRect.y2 - currentDrawRect.y1);

        ctx.fillStyle = hexToRgba(activeColor, 0.3);
        ctx.fillRect(minX, minY, w, h);
        ctx.strokeStyle = activeColor;
        ctx.lineWidth = 2 / zoom;
        ctx.setLineDash([4 / zoom, 2 / zoom]);
        ctx.strokeRect(minX, minY, w, h);
        ctx.setLineDash([]);
      }

      // Draw Marquee Selection Box preview (Area selection)
      if (isMarqueeSelecting && currentMarqueeRect) {
        const minX = Math.min(currentMarqueeRect.x1, currentMarqueeRect.x2);
        const minY = Math.min(currentMarqueeRect.y1, currentMarqueeRect.y2);
        const w = Math.abs(currentMarqueeRect.x2 - currentMarqueeRect.x1);
        const h = Math.abs(currentMarqueeRect.y2 - currentMarqueeRect.y1);

        ctx.fillStyle = 'rgba(59, 130, 246, 0.15)';
        ctx.fillRect(minX, minY, w, h);
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 1.5 / zoom;
        ctx.setLineDash([5 / zoom, 3 / zoom]);
        ctx.strokeRect(minX, minY, w, h);
        ctx.setLineDash([]);
      }
    } else if (cropRect) {
      // IN CROP MODE: Render Dimmed Mask outside Crop Rect
      const minX = Math.min(cropRect.x1, cropRect.x2);
      const minY = Math.min(cropRect.y1, cropRect.y2);
      const maxX = Math.max(cropRect.x1, cropRect.x2);
      const maxY = Math.max(cropRect.y1, cropRect.y2);
      const w = maxX - minX;
      const h = maxY - minY;

      ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
      ctx.fillRect(0, 0, img.width, minY);
      ctx.fillRect(0, maxY, img.width, img.height - maxY);
      ctx.fillRect(0, minY, minX, h);
      ctx.fillRect(maxX, minY, img.width - maxX, h);

      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.5 / zoom;
      ctx.setLineDash([6 / zoom, 4 / zoom]);
      ctx.strokeRect(minX, minY, w, h);
      ctx.setLineDash([]);

      const handles = getBoxHandlePositions(cropRect);
      const handleRadius = 6 / zoom;
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2 / zoom;

      Object.values(handles).forEach(pos => {
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, handleRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    }

    ctx.restore();
  }, [
    currentImage,
    visibleAnnotations,
    selectedBoxIds,
    zoom,
    pan,
    viewAdjustments,
    isDrawing,
    currentDrawRect,
    isMarqueeSelecting,
    currentMarqueeRect,
    activeClassId,
    classes,
    isCropMode,
    cropRect
  ]);

  useEffect(() => {
    renderCanvas();
  }, [renderCanvas]);

  // Mouse Wheel Zoom centered on pointer
  // Mouse Wheel Zoom centered on pointer
  const handleWheel = (e) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const zoomFactor = e.deltaY < 0 ? 1.16 : 0.86;
    performZoom(zoomFactor, mouseX, mouseY);
  };

  // Double Click Zoom
  const handleDoubleClick = (e) => {
    if (activeTool === 'add_box' || isCropMode) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    if (e.shiftKey || e.altKey) {
      performZoom(0.7, mouseX, mouseY);
    } else {
      performZoom(1.4, mouseX, mouseY);
    }
  };


  // Mouse Down
  const handleMouseDown = (e) => {
    const canvas = canvasRef.current;
    if (!canvas || !imageObjRef.current) return;
    const rect = canvas.getBoundingClientRect();

    const imgCoords = screenToImageCoords(e.clientX, e.clientY, rect, pan.x, pan.y, zoom);

    // Pan mode activated by:
    // 1) Spacebar or 'H' key held down
    // 2) Middle mouse click (e.button === 1)
    // 3) Right mouse drag (e.button === 2)
    // 4) Hand / Pan tool active
    if (e.button === 1 || e.button === 2 || isHandKeyHeldRef.current || activeTool === 'pan') {
      if (e.button === 2) {
        isRightPanningRef.current = true;
      }
      setIsPanning(true);
      setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
      return;
    }

    if (e.button !== 0) return;


    // Handle CROP MODE interactions
    if (isCropMode && cropRect) {
      const handle = hitTestResizeHandle(imgCoords.x, imgCoords.y, cropRect, zoom, 12);
      if (handle) {
        setCropResizeHandle(handle);
        return;
      }

      if (isPointInsideBox(imgCoords.x, imgCoords.y, cropRect)) {
        setIsDraggingCrop(true);
        setDragStartCoords({ x: imgCoords.x, y: imgCoords.y });
        return;
      }

      setCropRect({
        x1: imgCoords.x,
        y1: imgCoords.y,
        x2: imgCoords.x,
        y2: imgCoords.y
      });
      setCropResizeHandle('se');
      return;
    }

    // Normal Mode: Check resize handles of single selected box
    if (selectedBoxIds.size === 1) {
      const selectedBox = annotations.find(a => selectedBoxIds.has(a.id));
      if (selectedBox) {
        const handle = hitTestResizeHandle(imgCoords.x, imgCoords.y, selectedBox, zoom);
        if (handle) {
          setActiveResizeHandle(handle);
          return;
        }
      }
    }

    // Add Box Tool
    if (activeTool === 'add_box') {
      setIsDrawing(true);
      setDrawStart(imgCoords);
      setCurrentDrawRect({ x1: imgCoords.x, y1: imgCoords.y, x2: imgCoords.x, y2: imgCoords.y });
      return;
    }

    // Select Tool: hit test boxes
    let hitBox = null;
    for (let i = visibleAnnotations.length - 1; i >= 0; i--) {
      const box = visibleAnnotations[i];
      if (isPointInsideBox(imgCoords.x, imgCoords.y, box)) {
        hitBox = box;
        break;
      }
    }

    if (hitBox) {
      if (e.shiftKey) {
        toggleBoxSelection(hitBox.id);
      } else {
        if (!selectedBoxIds.has(hitBox.id)) {
          setSelectedBoxIds(new Set([hitBox.id]));
        }
        setIsDraggingBox(true);
        setDragStartCoords({ x: imgCoords.x, y: imgCoords.y });
      }
    } else {
      if (!e.shiftKey) {
        setSelectedBoxIds(new Set());
      }
      setIsMarqueeSelecting(true);
      setMarqueeStart(imgCoords);
      setCurrentMarqueeRect({ x1: imgCoords.x, y1: imgCoords.y, x2: imgCoords.x, y2: imgCoords.y });
    }
  };

  // Mouse Move
  const handleMouseMove = (e) => {
    const canvas = canvasRef.current;
    if (!canvas || !imageObjRef.current) return;
    const rect = canvas.getBoundingClientRect();

    const imgCoords = screenToImageCoords(e.clientX, e.clientY, rect, pan.x, pan.y, zoom);
    setMouseImgCoords({ x: Math.round(imgCoords.x), y: Math.round(imgCoords.y) });

    if (isPanning) {
      setPan({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y
      });
      return;
    }

    if (isMarqueeSelecting && marqueeStart) {
      setCurrentMarqueeRect({
        x1: marqueeStart.x,
        y1: marqueeStart.y,
        x2: imgCoords.x,
        y2: imgCoords.y
      });
      return;
    }

    if (isCropMode && cropResizeHandle && cropRect) {
      const img = imageObjRef.current;
      let { x1, y1, x2, y2 } = cropRect;
      const minX = Math.min(x1, x2);
      const maxX = Math.max(x1, x2);
      const minY = Math.min(y1, y2);
      const maxY = Math.max(y1, y2);

      let newX1 = minX, newY1 = minY, newX2 = maxX, newY2 = maxY;
      const clampedX = Math.max(0, Math.min(img.width, imgCoords.x));
      const clampedY = Math.max(0, Math.min(img.height, imgCoords.y));

      if (cropResizeHandle.includes('w')) newX1 = clampedX;
      if (cropResizeHandle.includes('e')) newX2 = clampedX;
      if (cropResizeHandle.includes('n')) newY1 = clampedY;
      if (cropResizeHandle.includes('s')) newY2 = clampedY;

      setCropRect({
        x1: Math.min(newX1, newX2),
        y1: Math.min(newY1, newY2),
        x2: Math.max(newX1, newX2),
        y2: Math.max(newY1, newY2)
      });
      return;
    }

    if (isDrawing && drawStart) {
      setCurrentDrawRect({
        x1: drawStart.x,
        y1: drawStart.y,
        x2: imgCoords.x,
        y2: imgCoords.y
      });
      return;
    }

    if (activeResizeHandle && selectedBoxIds.size === 1) {
      const boxId = Array.from(selectedBoxIds)[0];
      const selectedBox = annotations.find(a => a.id === boxId);
      if (selectedBox) {
        let { x1, y1, x2, y2 } = selectedBox;
        const minX = Math.min(x1, x2);
        const maxX = Math.max(x1, x2);
        const minY = Math.min(y1, y2);
        const maxY = Math.max(y1, y2);

        let newX1 = minX, newY1 = minY, newX2 = maxX, newY2 = maxY;

        if (activeResizeHandle.includes('w')) newX1 = imgCoords.x;
        if (activeResizeHandle.includes('e')) newX2 = imgCoords.x;
        if (activeResizeHandle.includes('n')) newY1 = imgCoords.y;
        if (activeResizeHandle.includes('s')) newY2 = imgCoords.y;

        updateAnnotation(boxId, {
          x1: Math.min(newX1, newX2),
          y1: Math.min(newY1, newY2),
          x2: Math.max(newX1, newX2),
          y2: Math.max(newY1, newY2)
        });
      }
      return;
    }

    if (isDraggingBox && selectedBoxIds.size > 0) {
      const dx = imgCoords.x - dragStartCoords.x;
      const dy = imgCoords.y - dragStartCoords.y;
      setDragStartCoords({ x: imgCoords.x, y: imgCoords.y });

      selectedBoxIds.forEach(id => {
        const box = annotations.find(a => a.id === id);
        if (box) {
          updateAnnotation(id, {
            x1: Math.round(box.x1 + dx),
            y1: Math.round(box.y1 + dy),
            x2: Math.round(box.x2 + dx),
            y2: Math.round(box.y2 + dy)
          });
        }
      });
      return;
    }
  };

  // Mouse Up
  const handleMouseUp = (e) => {
    if (isPanning) {
      setIsPanning(false);
      isRightPanningRef.current = false;
    }

    if (isCropMode) {
      if (cropResizeHandle) setCropResizeHandle(null);
      if (isDraggingCrop) setIsDraggingCrop(false);
      return;
    }

    if (isMarqueeSelecting && currentMarqueeRect) {
      const w = Math.abs(currentMarqueeRect.x2 - currentMarqueeRect.x1);
      const h = Math.abs(currentMarqueeRect.y2 - currentMarqueeRect.y1);

      if (w >= 4 && h >= 4) {
        const matched = visibleAnnotations.filter(box => isBoxIntersectingRect(box, currentMarqueeRect));
        const matchedIds = matched.map(b => b.id);
        
        if (e.shiftKey) {
          setSelectedBoxIds(prev => new Set([...prev, ...matchedIds]));
        } else {
          setSelectedBoxIds(new Set(matchedIds));
        }
      }
      setIsMarqueeSelecting(false);
      setMarqueeStart(null);
      setCurrentMarqueeRect(null);
    }

    if (isDrawing && currentDrawRect) {
      const w = Math.abs(currentDrawRect.x2 - currentDrawRect.x1);
      const h = Math.abs(currentDrawRect.y2 - currentDrawRect.y1);

      if (w >= 5 && h >= 5) {
        addAnnotation(currentDrawRect);
      }
      setIsDrawing(false);
      setDrawStart(null);
      setCurrentDrawRect(null);
    }

    if (activeResizeHandle) setActiveResizeHandle(null);
    if (isDraggingBox) setIsDraggingBox(false);
  };

  const getCursorStyle = () => {
    if (isPanning) return 'grabbing';
    if (isHandKeyHeld || activeTool === 'pan') return 'grab';
    if (isCropMode) {
      if (cropResizeHandle) return 'crosshair';
      if (isDraggingCrop) return 'move';
      return 'crosshair';
    }
    if (activeResizeHandle) return 'crosshair';
    if (activeTool === 'add_box') return 'crosshair';
    if (isMarqueeSelecting) return 'crosshair';
    return 'default';
  };

  const singleSelectedBox = selectedBoxIds.size === 1 ? annotations.find(a => selectedBoxIds.has(a.id)) : null;

  return (
    <div 
      ref={containerRef}
      className="relative flex-1 h-full bg-[#0a0c12] overflow-hidden select-none"
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onDoubleClick={handleDoubleClick}
      onContextMenu={(e) => e.preventDefault()}
    >


      <canvas 
        ref={canvasRef} 
        className="w-full h-full block" 
        style={{ cursor: getCursorStyle() }}
      />

      {/* Multi-Selection Floating Action Bar */}
      {selectedBoxIds.size > 1 && !isCropMode && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-[#121622]/95 backdrop-blur border border-blue-500/50 px-4 py-2 rounded-xl text-xs text-slate-200 shadow-2xl flex items-center gap-4 z-40 animate-fade-in">
          <div className="flex items-center gap-2">
            <Layers size={16} className="text-blue-400" />
            <span className="font-semibold text-white">{selectedBoxIds.size}</span>
            <span className="text-slate-300">boxes selected</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={deleteSelectedAnnotations}
              className="flex items-center gap-1.5 px-3 py-1 bg-red-600 hover:bg-red-500 text-white rounded-lg font-medium shadow-md shadow-red-600/20 transition-all"
              title="Delete all selected boxes (Delete key)"
            >
              <Trash2 size={13} />
              <span>Delete Selected ({selectedBoxIds.size})</span>
            </button>

            <button
              onClick={() => setSelectedBoxIds(new Set())}
              className="flex items-center gap-1 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700 transition-all text-[11px]"
              title="Deselect all (Escape key)"
            >
              <X size={13} />
              <span>Deselect</span>
            </button>
          </div>
        </div>
      )}

      {/* Floating Crop Control Bar */}
      {isCropMode && cropRect && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-[#121622]/95 backdrop-blur border border-amber-500/50 px-4 py-2 rounded-xl text-xs text-slate-200 shadow-2xl flex items-center gap-4 z-40">
          <div className="flex items-center gap-2">
            <CropIcon size={16} className="text-amber-400" />
            <span className="font-semibold text-white">Crop Mode:</span>
            <span className="font-mono text-amber-300 font-bold">
              {Math.round(Math.abs(cropRect.x2 - cropRect.x1))} × {Math.round(Math.abs(cropRect.y2 - cropRect.y1))} px
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={applyCrop}
              className="flex items-center gap-1.5 px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-medium shadow-md shadow-emerald-600/20 transition-all"
            >
              <Check size={14} />
              <span>Apply Crop</span>
            </button>

            <button
              onClick={cancelCropMode}
              className="flex items-center gap-1.5 px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700 transition-all"
            >
              <X size={14} />
              <span>Cancel</span>
            </button>
          </div>
        </div>
      )}

      {/* Floating Status / Coordinates Overlay */}
      <div className="absolute bottom-3 left-4 bg-[#121622]/90 backdrop-blur border border-[#1f2638] px-3 py-1.5 rounded-lg text-[11px] text-slate-300 font-mono flex items-center gap-4 shadow-lg pointer-events-none z-20">
        <div>
          <span className="text-slate-500">X:</span> {mouseImgCoords.x} <span className="text-slate-500">Y:</span> {mouseImgCoords.y}
        </div>

        <div className="flex items-center gap-1.5 border-l border-slate-700 pl-3 text-slate-300">
          <span className="text-slate-500">Total Boxes:</span>
          <span className="font-bold text-sky-400">{annotations.length}</span>
        </div>

        {singleSelectedBox && !isCropMode && (
          <div className="flex items-center gap-2 border-l border-slate-700 pl-3">
            <span className="text-slate-500">Box:</span>
            <span className="text-blue-400 font-bold">{singleSelectedBox.character || singleSelectedBox.class_name}</span>
            <span>({Math.round(Math.abs(singleSelectedBox.x2 - singleSelectedBox.x1))}×{Math.round(Math.abs(singleSelectedBox.y2 - singleSelectedBox.y1))}px)</span>
            <span className="text-[10px] bg-slate-800 px-1.5 py-0.2 rounded text-slate-400 border border-slate-700 font-mono">{singleSelectedBox.source}</span>
          </div>
        )}

        {selectedBoxIds.size > 1 && !isCropMode && (
          <div className="flex items-center gap-1.5 border-l border-slate-700 pl-3 text-sky-400 font-medium">
            <Layers size={13} />
            <span>{selectedBoxIds.size} boxes selected</span>
          </div>
        )}

      </div>
    </div>
  );
}
