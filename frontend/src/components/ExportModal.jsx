import React, { useState } from 'react';
import { 
  X, 
  Download, 
  CheckCircle2, 
  AlertCircle, 
  FolderCheck, 
  Layers 
} from 'lucide-react';
import { useAnnotation } from '../store/AnnotationContext';
import { api } from '../services/api';

export default function ExportModal() {
  const {
    isExportOpen,
    setIsExportOpen,
    project
  } = useAnnotation();

  const [splitMode, setSplitMode] = useState('TRAIN_VAL_TEST');
  const [trainRatio, setTrainRatio] = useState(0.8);
  const [valRatio, setValRatio] = useState(0.1);
  const [testRatio, setTestRatio] = useState(0.1);
  const [onlyReviewed, setOnlyReviewed] = useState(false);
  const [outputFolder, setOutputFolder] = useState('yolo_dataset');
  const [loading, setLoading] = useState(false);
  const [exportResult, setExportResult] = useState(null);

  if (!isExportOpen) return null;

  const handleExport = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const res = await api.exportYolo({
        split_mode: splitMode,
        train_ratio: Number(trainRatio),
        val_ratio: Number(valRatio),
        test_ratio: Number(testRatio),
        only_reviewed: onlyReviewed,
        output_folder_name: outputFolder.trim() || 'yolo_dataset'
      });
      setExportResult(res);
    } catch (err) {
      alert(`Export failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className="bg-[#121622] border border-[#262f46] rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#20273a] pb-3">
          <div className="flex items-center gap-2">
            <Download size={18} className="text-blue-400" />
            <h3 className="text-base font-bold text-slate-100">Export YOLO Dataset</h3>
          </div>
          <button
            onClick={() => { setIsExportOpen(false); setExportResult(null); }}
            className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {exportResult ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 space-y-2">
              <div className="flex items-center gap-2 font-bold text-sm">
                <CheckCircle2 size={18} />
                <span>Dataset Exported Successfully!</span>
              </div>
              <div className="text-xs space-y-1 font-mono text-slate-300">
                <div>Images exported: {exportResult.total_exported}</div>
                <div>Total bounding boxes: {exportResult.total_boxes}</div>
                <div className="text-[11px] text-slate-400 break-all mt-2 pt-2 border-t border-emerald-500/20">
                  📁 {exportResult.export_path}
                </div>
              </div>
            </div>

            <button
              onClick={() => { setIsExportOpen(false); setExportResult(null); }}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs rounded-xl font-semibold transition-colors"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleExport} className="space-y-4 text-xs">
            {/* Split Mode */}
            <div>
              <label className="block font-semibold text-slate-300 mb-1.5">Dataset Structure</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSplitMode('TRAIN_VAL_TEST')}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    splitMode === 'TRAIN_VAL_TEST'
                      ? 'bg-blue-600/20 border-blue-500 text-blue-300 font-semibold'
                      : 'bg-[#0a0c12] border-[#20273a] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className="block font-bold">Train / Val / Test</span>
                  <span className="text-[10px] text-slate-500 mt-0.5 block">80% / 10% / 10% Splits</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSplitMode('ALL')}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    splitMode === 'ALL'
                      ? 'bg-blue-600/20 border-blue-500 text-blue-300 font-semibold'
                      : 'bg-[#0a0c12] border-[#20273a] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className="block font-bold">Flat Export (All)</span>
                  <span className="text-[10px] text-slate-500 mt-0.5 block">Single folder with data.yaml</span>
                </button>
              </div>
            </div>

            {/* Folder Name */}
            <div>
              <label className="block font-semibold text-slate-300 mb-1.5">Output Subfolder Name</label>
              <input
                type="text"
                value={outputFolder}
                onChange={(e) => setOutputFolder(e.target.value)}
                className="w-full bg-[#0a0c12] border border-[#20273a] rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-blue-500 font-mono"
              />
            </div>

            {/* Reviewed Only Checkbox */}
            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="onlyReviewed"
                checked={onlyReviewed}
                onChange={(e) => setOnlyReviewed(e.target.checked)}
                className="rounded bg-[#0a0c12] border-[#20273a] text-blue-600 focus:ring-0 w-4 h-4 cursor-pointer"
              />
              <label htmlFor="onlyReviewed" className="text-slate-300 cursor-pointer">
                Export only images marked as "Reviewed" (Ignore unreviewed)
              </label>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#20273a]">
              <button
                type="button"
                onClick={() => setIsExportOpen(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-medium transition-colors"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl font-semibold shadow-lg shadow-emerald-600/20 transition-all flex items-center gap-2"
              >
                {loading ? <span className="animate-spin">⟳</span> : <Download size={14} />}
                <span>Generate YOLO Export</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
