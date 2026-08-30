import React from 'react';
import { 
  Trash2, 
  Tag, 
  Info, 
  SlidersHorizontal,
  ChevronDown,
  Layers
} from 'lucide-react';
import { useAnnotation } from '../store/AnnotationContext';
import { getClassColor } from '../utils/colors';

export default function BoxDetailsPanel() {
  const {
    selectedBoxId,
    selectedBoxIds,
    annotations,
    classes,
    getClassById,
    updateAnnotation,
    deleteAnnotation,
    deleteSelectedAnnotations,
    changeAnnotationClass
  } = useAnnotation();

  if (selectedBoxIds.size === 0) return null;

  // Multi-box inspector
  if (selectedBoxIds.size > 1) {
    return (
      <div className="absolute top-3 right-4 w-72 bg-[#121622]/95 backdrop-blur border border-[#262e45] rounded-xl p-3 shadow-2xl z-30 select-none text-xs space-y-3">
        <div className="flex items-center justify-between border-b border-[#22283a] pb-2">
          <div className="flex items-center gap-2">
            <Layers size={15} className="text-blue-400" />
            <span className="font-semibold text-slate-200">
              {selectedBoxIds.size} Boxes Selected
            </span>
          </div>
          
          <button
            onClick={deleteSelectedAnnotations}
            className="p-1 text-slate-400 hover:text-red-400 rounded hover:bg-red-500/10 transition-colors"
            title="Delete Selected Boxes (Del)"
          >
            <Trash2 size={14} />
          </button>
        </div>

        {/* Change Class for All Selected */}
        <div className="bg-[#0a0c12] p-2.5 rounded-lg border border-[#1e2333] space-y-1.5">
          <label className="block text-[10px] text-slate-400 uppercase font-semibold">
            Change Class for All {selectedBoxIds.size} Boxes
          </label>
          <select
            onChange={(e) => {
              const newCid = Number(e.target.value);
              selectedBoxIds.forEach(id => changeAnnotationClass(id, newCid));
            }}
            defaultValue=""
            className="w-full bg-[#161a26] border border-[#2a3248] rounded px-2 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-blue-500 font-mono"
          >
            <option value="" disabled>Select new class...</option>
            {classes.map(c => (
              <option key={c.id} value={c.id}>
                #{c.id} {c.character || c.name} ({c.name})
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={deleteSelectedAnnotations}
          className="w-full py-1.5 bg-red-600/20 hover:bg-red-600/30 text-red-400 border border-red-500/30 rounded-lg flex items-center justify-center gap-1.5 transition-colors font-medium text-xs"
        >
          <Trash2 size={13} />
          <span>Delete All {selectedBoxIds.size} Selected Boxes</span>
        </button>
      </div>
    );
  }

  // Single box inspector
  const box = annotations.find(a => a.id === selectedBoxId);
  if (!box) return null;

  const classInfo = getClassById(box.class_id);
  const color = getClassColor(box.class_id, classes);
  const w = Math.round(Math.abs(box.x2 - box.x1));
  const h = Math.round(Math.abs(box.y2 - box.y1));

  return (
    <div className="absolute top-3 right-4 w-72 bg-[#121622]/95 backdrop-blur border border-[#262e45] rounded-xl p-3 shadow-2xl z-30 select-none text-xs space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#22283a] pb-2">
        <div className="flex items-center gap-2">
          <span 
            className="w-3 h-3 rounded-full" 
            style={{ backgroundColor: color }}
          />
          <span className="font-semibold text-slate-200">Box Inspector</span>
        </div>
        
        <button
          onClick={() => deleteAnnotation(selectedBoxId)}
          className="p-1 text-slate-400 hover:text-red-400 rounded hover:bg-red-500/10 transition-colors"
          title="Delete Box (Del)"
        >
          <Trash2 size={14} />
        </button>
      </div>

      {/* Class Selector & Symbol */}
      <div className="flex items-center gap-3 bg-[#0a0c12] p-2.5 rounded-lg border border-[#1e2333]">
        <div className="w-12 h-12 rounded bg-[#161a26] border border-[#2a3248] flex items-center justify-center">
          <span className="text-2xl font-bold text-white">
            {classInfo.character || classInfo.name.slice(0, 2)}
          </span>
        </div>

        <div className="flex-1 min-w-0">
          <label className="block text-[10px] text-slate-400 uppercase font-semibold">
            Class ID & Name
          </label>
          <select
            value={box.class_id}
            onChange={(e) => changeAnnotationClass(box.id, Number(e.target.value))}
            className="w-full bg-[#161a26] border border-[#2a3248] rounded px-2 py-1 text-slate-200 text-xs focus:outline-none focus:border-blue-500 font-mono mt-0.5"
          >
            {classes.map(c => (
              <option key={c.id} value={c.id}>
                #{c.id} {c.character || c.name} ({c.name})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Box Metrics & Details */}
      <div className="grid grid-cols-2 gap-2 text-[11px]">
        <div className="bg-[#0a0c12] p-2 rounded border border-[#1e2333]">
          <span className="text-slate-500 block text-[10px]">Source</span>
          <span className={`font-semibold font-mono ${
            box.source === 'AUTO' ? 'text-blue-400' : box.source === 'EDITED' ? 'text-amber-400' : 'text-emerald-400'
          }`}>
            {box.source}
          </span>
        </div>

        <div className="bg-[#0a0c12] p-2 rounded border border-[#1e2333]">
          <span className="text-slate-500 block text-[10px]">Confidence</span>
          <span className="font-semibold font-mono text-slate-200">
            {box.confidence !== null ? `${Math.round(box.confidence * 100)}%` : '100% (Human)'}
          </span>
        </div>

        <div className="bg-[#0a0c12] p-2 rounded border border-[#1e2333]">
          <span className="text-slate-500 block text-[10px]">Position (X, Y)</span>
          <span className="font-mono text-slate-300">
            {Math.round(box.x1)}, {Math.round(box.y1)}
          </span>
        </div>

        <div className="bg-[#0a0c12] p-2 rounded border border-[#1e2333]">
          <span className="text-slate-500 block text-[10px]">Size (W × H)</span>
          <span className="font-mono text-slate-300">
            {w} × {h} px
          </span>
        </div>
      </div>
    </div>
  );
}
