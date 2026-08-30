import React, { useState } from 'react';
import { 
  X, 
  Settings, 
  CheckCircle2, 
  AlertTriangle, 
  FileCode, 
  HardDrive, 
  RefreshCw 
} from 'lucide-react';
import { useAnnotation } from '../store/AnnotationContext';
import { api } from '../services/api';

export default function SettingsModal() {
  const {
    isSettingsOpen,
    setIsSettingsOpen,
    modelStatus,
    checkModelStatus,
    setClasses,
    project
  } = useAnnotation();

  const [modelPathInput, setModelPathInput] = useState('');
  const [classesPathInput, setClassesPathInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState(null);

  if (!isSettingsOpen) return null;

  const handleApply = async (e) => {
    e.preventDefault();
    if (!modelPathInput.trim()) {
      alert("Please specify a YOLO model weights file path (.pt)");
      return;
    }

    try {
      setLoading(true);
      const res = await api.selectModel(modelPathInput.trim(), classesPathInput.trim() || undefined);
      setReport(res);
      await checkModelStatus();
      const updatedClasses = await api.getClasses();
      if (updatedClasses && updatedClasses.classes) {
        setClasses(updatedClasses.classes);
      }
    } catch (err) {
      alert(`Model selection error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className="bg-[#121622] border border-[#262f46] rounded-2xl max-w-xl w-full p-6 space-y-5 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#20273a] pb-3">
          <div className="flex items-center gap-2">
            <Settings size={18} className="text-blue-400" />
            <h3 className="text-base font-bold text-slate-100">Model & Classes Setup</h3>
          </div>
          <button
            onClick={() => setIsSettingsOpen(false)}
            className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Current Status Banner */}
        {modelStatus && (
          <div className={`p-3.5 rounded-xl border flex items-start gap-3 ${
            modelStatus.is_blocked 
              ? 'bg-red-500/10 border-red-500/30 text-red-300' 
              : modelStatus.status === 'LOADED'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-slate-800/40 border-slate-700 text-slate-300'
          }`}>
            {modelStatus.is_blocked ? (
              <AlertTriangle size={18} className="text-red-400 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 size={18} className="text-emerald-400 shrink-0 mt-0.5" />
            )}
            <div className="text-xs space-y-1 min-w-0">
              <div className="font-semibold">{modelStatus.message}</div>
              {modelStatus.model_path && (
                <div className="font-mono text-[11px] opacity-80 truncate" title={modelStatus.model_path}>
                  Weights: {modelStatus.model_path}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Form Inputs */}
        <form onSubmit={handleApply} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              YOLO Model Weights Path (.pt)
            </label>
            <input
              type="text"
              placeholder="e.g. D:\models\yolov8n.pt"
              value={modelPathInput}
              onChange={(e) => setModelPathInput(e.target.value)}
              className="w-full bg-[#0a0c12] border border-[#20273a] rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500 font-mono"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Supports any Ultralytics YOLO architecture (v8, v9, v10, v11).
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Classes File Path (Optional / classes.txt)
            </label>
            <input
              type="text"
              placeholder="e.g. D:\dataset\classes.txt (leave empty to auto-load from model)"
              value={classesPathInput}
              onChange={(e) => setClassesPathInput(e.target.value)}
              className="w-full bg-[#0a0c12] border border-[#20273a] rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500 font-mono"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#20273a]">
            <button
              type="button"
              onClick={() => setIsSettingsOpen(false)}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-xl font-medium transition-colors"
            >
              Close
            </button>

            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs rounded-xl font-semibold shadow-lg shadow-blue-600/20 transition-all flex items-center gap-2"
            >
              {loading ? <RefreshCw size={14} className="animate-spin" /> : null}
              <span>Load & Validate Model</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
