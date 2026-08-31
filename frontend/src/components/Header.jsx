import React from 'react';
import { 
  Home,
  FolderOpen, 
  Settings, 
  Download, 
  Sparkles, 
  CheckCircle2, 
  AlertTriangle, 
  Database, 
  Save, 
  HelpCircle,
  Archive,
  Layers
} from 'lucide-react';
import { useAnnotation } from '../store/AnnotationContext';

export default function Header() {
  const {
    project,
    goToHome,
    currentImage,
    annotations,
    modelStatus,
    saveStatus,
    saveCurrentAnnotations,
    setIsSettingsOpen,
    setIsExportOpen,
    setIsBackupOpen,
    setIsOpenFolderOpen,
    runAutoLabelActive,
    runAutoLabelAll,
    markImageReviewed,
    loading
  } = useAnnotation();

  const getStatusBadge = () => {
    if (!modelStatus) return null;
    if (modelStatus.is_blocked) {
      return (
        <button 
          onClick={() => setIsSettingsOpen(true)}
          className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-500/10 border border-red-500/30 text-red-400 text-xs hover:bg-red-500/20 transition-colors"
          title={modelStatus.message}
        >
          <AlertTriangle size={13} />
          <span>Model Blocked</span>
        </button>
      );
    }
    if (modelStatus.status === 'LOADED') {
      return (
        <button 
          onClick={() => setIsSettingsOpen(true)}
          className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs hover:bg-emerald-500/20 transition-colors"
          title={`Loaded: ${modelStatus.model_classes_count} classes`}
        >
          <CheckCircle2 size={13} />
          <span>Model Active ({modelStatus.model_classes_count} Classes)</span>
        </button>
      );
    }
    return (
      <button 
        onClick={() => setIsSettingsOpen(true)}
        className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-400 text-xs hover:bg-slate-700 transition-colors"
      >
        <Database size={13} />
        <span>Manual Mode (No Model)</span>
      </button>
    );
  };

  return (
    <header className="h-14 bg-[#121622] border-b border-[#1f2638] flex items-center justify-between px-4 z-20 select-none">
      {/* Left: Branding & Project */}
      <div className="flex items-center gap-3">
        <div 
          onClick={goToHome}
          className="flex items-center gap-2 cursor-pointer group"
          title="Return to Home Screen / Projects List"
        >
          <div className="w-8 h-8 rounded-lg bg-blue-600 group-hover:bg-blue-500 flex items-center justify-center font-bold text-white shadow-lg shadow-blue-600/30 transition-all">
            <Layers size={18} />
          </div>
          <div>
            <h1 className="font-bold text-sm text-slate-100 group-hover:text-blue-300 flex items-center gap-2 tracking-wide transition-colors">
              <span>Universal YOLO Studio</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 font-mono">v1.0</span>
            </h1>
            <p className="text-[10px] text-slate-400 font-mono truncate max-w-[240px]">
              {project?.active ? project.name : 'No project open'}
            </p>
          </div>
        </div>

        <div className="h-5 w-[1px] bg-[#22283a] mx-1"></div>

        {/* Home Button */}
        <button
          onClick={goToHome}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-[#181d2c] hover:bg-[#20273a] text-slate-200 text-xs rounded-lg border border-[#262f46] transition-all font-medium"
          title="Return to Home / Projects Screen"
        >
          <Home size={14} className="text-amber-400" />
          <span>Home</span>
        </button>

        {/* Open Project Folder Button */}
        <button
          onClick={() => setIsOpenFolderOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-[#181d2c] hover:bg-[#20273a] text-slate-200 text-xs rounded-lg border border-[#262f46] transition-all font-medium"
          title="Open Image Folder / Project"
        >
          <FolderOpen size={14} className="text-blue-400" />
          <span>Open Folder</span>
        </button>

        {getStatusBadge()}
      </div>

      {/* Center: Image Details & Boxes Count Indicator */}
      <div className="flex items-center gap-3">
        {currentImage && (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-300 font-mono font-medium truncate max-w-[200px]" title={currentImage.filename}>
              {currentImage.filename}
            </span>
            <span className="text-slate-600">•</span>
            <span className="text-slate-400 font-mono">
              {currentImage.width} × {currentImage.height}
            </span>
            <span className="text-slate-600">•</span>
            <span 
              className="flex items-center gap-1.5 font-mono font-bold text-sky-300 bg-sky-500/15 border border-sky-500/30 px-2.5 py-0.5 rounded-lg shadow-sm"
              title={`${annotations.length} bounding boxes on this image`}
            >
              <Layers size={13} className="text-sky-400" />
              <span>{annotations.length} Boxes</span>
            </span>
          </div>
        )}

        <div className="flex items-center gap-1.5 text-xs">

          {saveStatus === 'SAVING' && (
            <span className="text-amber-400 flex items-center gap-1 font-mono text-[11px]">
              <span className="animate-spin text-xs">⟳</span> Saving...
            </span>
          )}
          {saveStatus === 'SAVED' && (
            <span className="text-emerald-400 flex items-center gap-1 font-mono text-[11px]">
              <CheckCircle2 size={12} /> Auto-Saved
            </span>
          )}
          {saveStatus === 'UNSAVED' && (
            <button
              onClick={saveCurrentAnnotations}
              className="text-amber-300 hover:text-amber-200 flex items-center gap-1 font-mono text-[11px] underline"
            >
              <Save size={12} /> Save
            </button>
          )}
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2">
        {/* Auto-Label Single Image */}
        <button
          onClick={runAutoLabelActive}
          disabled={!currentImage || modelStatus?.is_blocked || loading}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:hover:bg-blue-600 text-white text-xs rounded-lg font-medium shadow-md shadow-blue-600/20 transition-all"
          title="Run Auto-Labeling with YOLO on this image"
        >
          <Sparkles size={14} />
          <span>Auto-Label</span>
        </button>

        {/* Mark Reviewed */}
        <button
          onClick={markImageReviewed}
          disabled={!currentImage}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs rounded-lg font-medium shadow-md shadow-emerald-600/20 transition-all"
          title="Mark image as reviewed and move to next"
        >
          <CheckCircle2 size={14} />
          <span>Reviewed (Done)</span>
        </button>

        <div className="h-5 w-[1px] bg-[#22283a] mx-1"></div>

        {/* Export YOLO Dataset */}
        <button
          onClick={() => setIsExportOpen(true)}
          disabled={!project?.active}
          className="p-1.5 bg-[#181d2c] hover:bg-[#20273a] text-slate-300 hover:text-white rounded-lg border border-[#262f46] transition-colors"
          title="Export YOLO Dataset"
        >
          <Download size={15} />
        </button>

        {/* Backup Project */}
        <button
          onClick={() => setIsBackupOpen(true)}
          disabled={!project?.active}
          className="p-1.5 bg-[#181d2c] hover:bg-[#20273a] text-slate-300 hover:text-white rounded-lg border border-[#262f46] transition-colors"
          title="Backup Annotations (Zip)"
        >
          <Archive size={15} />
        </button>

        {/* Settings */}
        <button
          onClick={() => setIsSettingsOpen(true)}
          className="p-1.5 bg-[#181d2c] hover:bg-[#20273a] text-slate-300 hover:text-white rounded-lg border border-[#262f46] transition-colors"
          title="Model & Classes Settings"
        >
          <Settings size={15} />
        </button>
      </div>
    </header>
  );
}
