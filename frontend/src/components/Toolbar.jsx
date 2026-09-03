import React, { useState } from 'react';
import { 
  MousePointer, 
  SquareDashed, 
  Hand, 
  Crop,
  Wand2,
  Trash2, 
  Eraser,
  Undo2, 
  Redo2, 
  ZoomIn, 
  ZoomOut, 
  Maximize2, 
  RotateCcw,
  RotateCw,
  Sliders,
  Filter,
  Eye,
  SlidersHorizontal,
  RefreshCw,
  Sparkles,
  Contrast,
  Binary,
  VolumeX,
  FlipHorizontal
} from 'lucide-react';
import { useAnnotation } from '../store/AnnotationContext';

export default function Toolbar() {
  const {
    activeTool,
    setActiveTool,
    selectedBoxId,
    deleteAnnotation,
    clearAutoAnnotations,
    clearAllAnnotations,
    undo,
    redo,
    undoStack,
    redoStack,
    zoom,
    setZoom,
    setPan,
    viewAdjustments,
    setViewAdjustments,
    confidenceThreshold,
    setConfidenceThreshold,
    sourceFilter,
    setSourceFilter,
    annotations,
    isCropMode,
    startCropMode,
    cancelCropMode,
    rotateImage,
    deleteImage,
    enhanceImage,
    resetImageToOriginal,
    currentImage
  } = useAnnotation();



  const [showAdjustments, setShowAdjustments] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showEnhanceMenu, setShowEnhanceMenu] = useState(false);
  const [showClearMenu, setShowClearMenu] = useState(false);

  const handleFitScreen = () => {
    setZoom(1);
    setPan({ x: 40, y: 40 });
  };

  const handleResetZoom = () => {
    setZoom(1.0);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div className="h-11 bg-[#121622] border-b border-[#1f2638] flex items-center justify-between px-3 text-xs z-10 select-none">
      {/* Left: Primary Interactive Tools */}
      <div className="flex items-center gap-1.5">
        <div className="flex items-center bg-[#0a0c12] p-0.5 rounded-lg border border-[#1f2638]">
          <button
            onClick={() => { if (isCropMode) cancelCropMode(); setActiveTool('select'); }}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-all ${
              activeTool === 'select' && !isCropMode
                ? 'bg-blue-600 text-white font-medium shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Select & Move Tool (V) • Tip: Hold Space or H anytime to Pan"
          >
            <MousePointer size={13} />
            <span>Select (V)</span>
          </button>

          <button
            onClick={() => { if (isCropMode) cancelCropMode(); setActiveTool('add_box'); }}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-all ${
              activeTool === 'add_box' && !isCropMode
                ? 'bg-blue-600 text-white font-medium shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Add Box Tool (R) • Tip: Hold Space or H anytime to Pan"
          >
            <SquareDashed size={13} />
            <span>Add Box (R)</span>
          </button>

          <button
            onClick={() => { if (isCropMode) cancelCropMode(); setActiveTool('pan'); }}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-all ${
              activeTool === 'pan' && !isCropMode
                ? 'bg-blue-600 text-white font-medium shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Pan / Hand Tool (H) • Tip: Hold Space or H key to pan without switching tools"
          >
            <Hand size={13} />
            <span>Pan (H)</span>
          </button>


          {/* Crop Tool Button */}
          <button
            onClick={() => {
              if (isCropMode) cancelCropMode();
              else startCropMode();
            }}
            disabled={!currentImage}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-all ${
              isCropMode
                ? 'bg-amber-600 text-white font-medium shadow'
                : 'text-slate-400 hover:text-slate-200 disabled:opacity-30'
            }`}
            title="Crop Image Area (C)"
          >
            <Crop size={13} />
            <span>{isCropMode ? 'Cancel Crop' : 'Crop (C)'}</span>
          </button>
        </div>

        {/* Rotate Image Controls */}
        <div className="flex items-center bg-[#0a0c12] p-0.5 rounded-lg border border-[#1f2638]">
          <button
            onClick={() => rotateImage(270)}
            disabled={!currentImage || isCropMode}
            className="p-1.5 text-slate-400 hover:text-white rounded hover:bg-slate-800 disabled:opacity-30 transition-all"
            title="Rotate Left 90° (Counter-Clockwise)"
          >
            <RotateCcw size={13} />
          </button>
          <button
            onClick={() => rotateImage(90)}
            disabled={!currentImage || isCropMode}
            className="p-1.5 text-slate-400 hover:text-white rounded hover:bg-slate-800 disabled:opacity-30 transition-all"
            title="Rotate Right 90° (Clockwise)"
          >
            <RotateCw size={13} />
          </button>
        </div>

        {/* Enhance Dropdown Menu */}
        <div className="relative">

          <button
            onClick={() => { setShowEnhanceMenu(!showEnhanceMenu); setShowAdjustments(false); setShowFilters(false); setShowClearMenu(false); }}
            disabled={!currentImage}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border transition-all ${
              showEnhanceMenu
                ? 'bg-amber-600/20 text-amber-300 border-amber-500/40 font-medium'
                : 'bg-[#0a0c12] text-slate-300 hover:text-white border-[#1f2638] disabled:opacity-30'
            }`}
            title="Enhance Image with Computer Vision Filters"
          >
            <Wand2 size={13} className="text-amber-400" />
            <span>Enhance</span>
          </button>

          {showEnhanceMenu && (
            <div className="absolute left-0 top-8 w-64 bg-[#121622] border border-[#262d42] p-2 rounded-xl shadow-2xl z-50 space-y-1">
              <div className="text-[10px] font-semibold text-slate-400 px-2 py-1 uppercase tracking-wider">
                Image Enhancement Suite
              </div>

              <button
                onClick={() => { enhanceImage('auto'); setShowEnhanceMenu(false); }}
                className="w-full text-left px-2.5 py-1.5 hover:bg-[#1b2234] rounded-lg text-slate-200 flex items-center justify-between transition-colors"
              >
                <div className="flex items-center gap-2">
                  <Sparkles size={13} className="text-amber-400" />
                  <span>Auto Enhance (CLAHE + Sharp)</span>
                </div>
              </button>

              <button
                onClick={() => { enhanceImage('clahe'); setShowEnhanceMenu(false); }}
                className="w-full text-left px-2.5 py-1.5 hover:bg-[#1b2234] rounded-lg text-slate-200 flex items-center justify-between transition-colors"
              >
                <div className="flex items-center gap-2">
                  <Contrast size={13} className="text-blue-400" />
                  <span>Adaptive Contrast (CLAHE)</span>
                </div>
              </button>

              <button
                onClick={() => { enhanceImage('binarize'); setShowEnhanceMenu(false); }}
                className="w-full text-left px-2.5 py-1.5 hover:bg-[#1b2234] rounded-lg text-slate-200 flex items-center justify-between transition-colors"
              >
                <div className="flex items-center gap-2">
                  <Binary size={13} className="text-emerald-400" />
                  <span>Binarize / Threshold (Otsu)</span>
                </div>
              </button>

              <button
                onClick={() => { enhanceImage('sharpen'); setShowEnhanceMenu(false); }}
                className="w-full text-left px-2.5 py-1.5 hover:bg-[#1b2234] rounded-lg text-slate-200 flex items-center justify-between transition-colors"
              >
                <div className="flex items-center gap-2">
                  <Wand2 size={13} className="text-purple-400" />
                  <span>Sharpen Details</span>
                </div>
              </button>

              <button
                onClick={() => { enhanceImage('denoise'); setShowEnhanceMenu(false); }}
                className="w-full text-left px-2.5 py-1.5 hover:bg-[#1b2234] rounded-lg text-slate-200 flex items-center justify-between transition-colors"
              >
                <div className="flex items-center gap-2">
                  <VolumeX size={13} className="text-sky-400" />
                  <span>Denoise (Smooth BG)</span>
                </div>
              </button>

              <button
                onClick={() => { enhanceImage('invert'); setShowEnhanceMenu(false); }}
                className="w-full text-left px-2.5 py-1.5 hover:bg-[#1b2234] rounded-lg text-slate-200 flex items-center justify-between transition-colors"
              >
                <div className="flex items-center gap-2">
                  <FlipHorizontal size={13} className="text-rose-400" />
                  <span>Invert Colors (Negative)</span>
                </div>
              </button>

              <div className="border-t border-[#22283a] my-1"></div>

              <button
                onClick={() => { resetImageToOriginal(); setShowEnhanceMenu(false); }}
                className="w-full text-left px-2.5 py-1.5 hover:bg-red-500/10 text-red-400 rounded-lg flex items-center gap-2 transition-colors font-medium"
              >
                <RefreshCw size={13} />
                <span>Restore Original Image</span>
              </button>
            </div>
          )}
        </div>

        {/* Delete Single Selected Box */}
        <button
          onClick={() => selectedBoxId && deleteAnnotation(selectedBoxId)}
          disabled={!selectedBoxId}
          className="p-1.5 bg-[#0a0c12] hover:bg-red-500/20 text-slate-400 hover:text-red-400 disabled:opacity-30 rounded-md border border-[#1f2638] transition-all"
          title="Delete Selected Box (Del/Backspace)"
        >
          <Trash2 size={14} />
        </button>

        {/* Clear Annotations Dropdown */}
        <div className="relative">
          <button
            onClick={() => { setShowClearMenu(!showClearMenu); setShowEnhanceMenu(false); setShowAdjustments(false); setShowFilters(false); }}
            disabled={annotations.length === 0}
            className="p-1.5 bg-[#0a0c12] hover:bg-[#1b2234] text-slate-400 hover:text-slate-200 disabled:opacity-30 rounded-md border border-[#1f2638] transition-all flex items-center gap-1"
            title="Clear Annotations Options"
          >
            <Eraser size={14} />
          </button>

          {showClearMenu && (
            <div className="absolute left-0 top-8 w-56 bg-[#121622] border border-[#262d42] p-2 rounded-xl shadow-2xl z-50 space-y-1">
              <div className="text-[10px] font-semibold text-slate-400 px-2 py-1 uppercase tracking-wider">
                Clear & Reset
              </div>

              <button
                onClick={() => {
                  clearAutoAnnotations();
                  setShowClearMenu(false);
                }}
                className="w-full text-left px-2.5 py-1.5 hover:bg-[#1b2234] rounded-lg text-amber-300 flex items-center gap-2 transition-colors text-xs"
              >
                <Sparkles size={13} className="text-amber-400" />
                <span>Clear Auto-Labels Only</span>
              </button>

              <button
                onClick={() => {
                  clearAllAnnotations();
                  setShowClearMenu(false);
                }}
                className="w-full text-left px-2.5 py-1.5 hover:bg-red-500/10 text-red-400 rounded-lg flex items-center gap-2 transition-colors text-xs"
              >
                <Trash2 size={13} className="text-red-400" />
                <span>Clear All Boxes</span>
              </button>

              <div className="border-t border-[#22283a] my-1"></div>

              <button
                onClick={() => {
                  if (currentImage) deleteImage(currentImage.id);
                  setShowClearMenu(false);
                }}
                className="w-full text-left px-2.5 py-1.5 hover:bg-rose-500/20 text-rose-400 rounded-lg flex items-center gap-2 transition-colors text-xs font-semibold"
              >
                <Trash2 size={13} />
                <span>Delete Image from Project</span>
              </button>
            </div>
          )}
        </div>

        {/* Delete Image Directly */}
        <button
          onClick={() => currentImage && deleteImage(currentImage.id)}
          disabled={!currentImage}
          className="flex items-center gap-1 px-2 py-1 bg-[#0a0c12] hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 disabled:opacity-30 rounded-md border border-[#1f2638] hover:border-rose-500/40 transition-all text-xs"
          title="Delete current image from project"
        >
          <Trash2 size={13} className="text-rose-400" />
          <span className="hidden md:inline font-medium">Delete Image</span>
        </button>

        <div className="h-4 w-[1px] bg-[#1f2638] mx-1"></div>


        {/* Undo / Redo */}
        <button
          onClick={undo}
          disabled={undoStack.length === 0}
          className="p-1.5 bg-[#0a0c12] hover:bg-[#1b2234] text-slate-400 hover:text-slate-200 disabled:opacity-30 rounded-md border border-[#1f2638] transition-all"
          title="Undo (Ctrl+Z)"
        >
          <Undo2 size={14} />
        </button>

        <button
          onClick={redo}
          disabled={redoStack.length === 0}
          className="p-1.5 bg-[#0a0c12] hover:bg-[#1b2234] text-slate-400 hover:text-slate-200 disabled:opacity-30 rounded-md border border-[#1f2638] transition-all"
          title="Redo (Ctrl+Y)"
        >
          <Redo2 size={14} />
        </button>
      </div>

      {/* Center: Zoom Controls */}
      <div className="flex items-center gap-1.5 bg-[#0a0c12] px-2 py-0.5 rounded-lg border border-[#1f2638]">
        <button
          onClick={() => setZoom(prev => Math.max(0.2, prev - 0.2))}
          className="p-1 text-slate-400 hover:text-slate-200"
          title="Zoom Out (-)"
        >
          <ZoomOut size={13} />
        </button>

        <span className="font-mono text-slate-300 min-w-[45px] text-center font-medium">
          {Math.round(zoom * 100)}%
        </span>

        <button
          onClick={() => setZoom(prev => Math.min(8.0, prev + 0.2))}
          className="p-1 text-slate-400 hover:text-slate-200"
          title="Zoom In (+)"
        >
          <ZoomIn size={13} />
        </button>

        <div className="h-3 w-[1px] bg-[#1f2638] mx-1"></div>

        <button
          onClick={handleFitScreen}
          className="p-1 text-slate-400 hover:text-slate-200"
          title="Fit to Screen (F)"
        >
          <Maximize2 size={13} />
        </button>

        <button
          onClick={handleResetZoom}
          className="p-1 text-slate-400 hover:text-slate-200"
          title="Reset Zoom (100%)"
        >
          <RotateCcw size={13} />
        </button>
      </div>

      {/* Right: View & Confidence Filters */}
      <div className="flex items-center gap-2">
        {/* Source Filter Popover */}
        <div className="relative">
          <button
            onClick={() => { setShowFilters(!showFilters); setShowAdjustments(false); setShowEnhanceMenu(false); setShowClearMenu(false); }}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md border transition-all ${
              sourceFilter !== 'ALL' || confidenceThreshold !== 0.35
                ? 'bg-blue-600/20 text-blue-400 border-blue-500/40'
                : 'bg-[#0a0c12] text-slate-300 border-[#1f2638]'
            }`}
            title="Filter Annotations"
          >
            <Filter size={13} />
            <span>Filter</span>
          </button>

          {showFilters && (
            <div className="absolute right-0 top-8 w-64 bg-[#121622] border border-[#262d42] p-3 rounded-xl shadow-2xl z-50 space-y-3">
              <div>
                <label className="text-[10px] uppercase font-semibold text-slate-400 block mb-1">
                  Confidence Threshold: {Math.round(confidenceThreshold * 100)}%
                </label>
                <input
                  type="range"
                  min="0.05"
                  max="0.95"
                  step="0.05"
                  value={confidenceThreshold}
                  onChange={(e) => setConfidenceThreshold(parseFloat(e.target.value))}
                  className="w-full h-1 bg-[#1f2638] rounded-lg appearance-none cursor-pointer accent-blue-500"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase font-semibold text-slate-400 block mb-1">
                  Annotation Source Filter
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {['ALL', 'AUTO', 'HUMAN', 'EDITED', 'LOW_CONF'].map(src => (
                    <button
                      key={src}
                      onClick={() => setSourceFilter(src)}
                      className={`px-2 py-1 rounded text-[11px] font-mono border transition-all ${
                        sourceFilter === src
                          ? 'bg-blue-600 text-white border-blue-500 font-semibold'
                          : 'bg-[#0a0c12] text-slate-400 border-[#1f2638] hover:text-slate-200'
                      }`}
                    >
                      {src}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* View Adjustments Popover */}
        <div className="relative">
          <button
            onClick={() => { setShowAdjustments(!showAdjustments); setShowFilters(false); setShowEnhanceMenu(false); setShowClearMenu(false); }}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md border transition-all ${
              viewAdjustments.brightness !== 100 || viewAdjustments.contrast !== 100
                ? 'bg-blue-600/20 text-blue-400 border-blue-500/40'
                : 'bg-[#0a0c12] text-slate-300 border-[#1f2638]'
            }`}
            title="Image Display Adjustments"
          >
            <SlidersHorizontal size={13} />
            <span>Adjust</span>
          </button>

          {showAdjustments && (
            <div className="absolute right-0 top-8 w-60 bg-[#121622] border border-[#262d42] p-3 rounded-xl shadow-2xl z-50 space-y-3">
              <div>
                <div className="flex justify-between text-[11px] text-slate-300 mb-1">
                  <span>Brightness</span>
                  <span className="font-mono">{viewAdjustments.brightness}%</span>
                </div>
                <input
                  type="range"
                  min="30"
                  max="200"
                  value={viewAdjustments.brightness}
                  onChange={(e) => setViewAdjustments(prev => ({ ...prev, brightness: Number(e.target.value) }))}
                  className="w-full h-1 bg-[#1f2638] rounded-lg appearance-none cursor-pointer accent-blue-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-slate-300 mb-1">
                  <span>Contrast</span>
                  <span className="font-mono">{viewAdjustments.contrast}%</span>
                </div>
                <input
                  type="range"
                  min="30"
                  max="250"
                  value={viewAdjustments.contrast}
                  onChange={(e) => setViewAdjustments(prev => ({ ...prev, contrast: Number(e.target.value) }))}
                  className="w-full h-1 bg-[#1f2638] rounded-lg appearance-none cursor-pointer accent-blue-500"
                />
              </div>

              <button
                onClick={() => setViewAdjustments({ brightness: 100, contrast: 100 })}
                className="w-full py-1 text-[10px] bg-[#0a0c12] hover:bg-[#181d2c] border border-[#1f2638] rounded text-slate-400 hover:text-slate-200"
              >
                Reset Adjustments
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
