import React, { useState } from 'react';
import { 
  X, 
  FolderOpen, 
  Layers, 
  FileCode, 
  HardDrive,
  Sparkles
} from 'lucide-react';
import { useAnnotation } from '../store/AnnotationContext';

export default function OpenFolderModal() {
  const {
    isOpenFolderOpen,
    setIsOpenFolderOpen,
    openFolder,
    loading
  } = useAnnotation();

  const [folderPath, setFolderPath] = useState('');
  const [projectName, setProjectName] = useState('');
  const [classesFilePath, setClassesFilePath] = useState('');
  const [modelPath, setModelPath] = useState('');

  if (!isOpenFolderOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!folderPath.trim()) {
      alert("Please specify the absolute path to your images folder.");
      return;
    }

    await openFolder(
      folderPath.trim(),
      projectName.trim() || undefined,
      classesFilePath.trim() || undefined,
      modelPath.trim() || undefined
    );
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className="bg-[#121622] border border-[#262f46] rounded-2xl max-w-xl w-full p-6 space-y-5 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#20273a] pb-3">
          <div className="flex items-center gap-2">
            <FolderOpen size={18} className="text-blue-400" />
            <h3 className="text-base font-bold text-slate-100">Open Images Folder & Dataset</h3>
          </div>
          <button
            onClick={() => setIsOpenFolderOpen(false)}
            className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Images Folder Path */}
          <div>
            <label className="block font-semibold text-slate-200 mb-1.5">
              Folder Path (Images Folder OR Existing Project Folder)
            </label>
            <input
              type="text"
              placeholder="e.g. D:\MyImages or D:\Labeler\projects\Thaana_extracted_images"
              value={folderPath}
              onChange={(e) => setFolderPath(e.target.value)}
              required
              className="w-full bg-[#0a0c12] border border-[#20273a] rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-blue-500 font-mono"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Paste an image folder OR a previous project folder (contains project.json/annotations). Everything will be restored automatically!
            </p>
          </div>


          {/* Project / Language Name */}
          <div>
            <label className="block font-semibold text-slate-300 mb-1.5">
              Project / Language Name (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Arabic_Historical_OCR or Autonomous_Vehicles"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              className="w-full bg-[#0a0c12] border border-[#20273a] rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-blue-500 font-mono"
            />
          </div>

          {/* Classes File */}
          <div>
            <label className="block font-semibold text-slate-300 mb-1.5">
              Custom Classes File Path (Optional / classes.txt)
            </label>
            <input
              type="text"
              placeholder="e.g. D:\Datasets\classes.txt (Auto-detected if placed in image folder)"
              value={classesFilePath}
              onChange={(e) => setClassesFilePath(e.target.value)}
              className="w-full bg-[#0a0c12] border border-[#20273a] rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-blue-500 font-mono"
            />
          </div>

          {/* YOLO Model Weights Path */}
          <div>
            <label className="block font-semibold text-slate-300 mb-1.5">
              YOLO Model Weights Path (Optional / .pt)
            </label>
            <input
              type="text"
              placeholder="e.g. D:\models\best.pt (Leave empty for manual annotation without model)"
              value={modelPath}
              onChange={(e) => setModelPath(e.target.value)}
              className="w-full bg-[#0a0c12] border border-[#20273a] rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-blue-500 font-mono"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#20273a]">
            <button
              type="button"
              onClick={() => setIsOpenFolderOpen(false)}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-medium transition-colors"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-xl font-semibold shadow-lg shadow-blue-600/20 transition-all flex items-center gap-2"
            >
              {loading ? <span className="animate-spin">⟳</span> : <FolderOpen size={14} />}
              <span>Open & Initialize</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
