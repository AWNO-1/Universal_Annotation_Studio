import React, { useState } from 'react';
import { 
  Check, 
  ChevronRight, 
  ChevronLeft, 
  Eye, 
  Filter, 
  Search, 
  RotateCcw,
  Sparkles
} from 'lucide-react';
import { useAnnotation } from '../store/AnnotationContext';
import { getClassColor } from '../utils/colors';

export default function ClassPanel() {
  const {
    classes,
    activeClassId,
    setActiveClassId,
    selectedClasses,
    toggleClassFilter,
    setSingleClassFilter,
    clearClassFilter,
    reviewedClasses,
    toggleReviewedClass,
    annotations,
    isClassReviewMode,
    setIsClassReviewMode,
    nextClass,
    prevClass
  } = useAnnotation();

  const [searchTerm, setSearchTerm] = useState('');

  // Compute bounding box counts per class on current image
  const classCounts = {};
  annotations.forEach(ann => {
    classCounts[ann.class_id] = (classCounts[ann.class_id] || 0) + 1;
  });

  const filteredClasses = classes.filter(c => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return c.name.toLowerCase().includes(term) || String(c.id).includes(term) || (c.character && c.character.toLowerCase().includes(term));
  });

  return (
    <aside className="w-64 bg-[#121622] border-r border-[#1f2638] flex flex-col h-full select-none z-10">
      {/* Header & Stepper Review Mode */}
      <div className="p-3 border-b border-[#1f2638] space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-xs text-slate-200">Classes Registry</span>
            <span className="text-[10px] bg-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded font-mono">
              {classes.length}
            </span>
          </div>

          <button
            onClick={() => setIsClassReviewMode(!isClassReviewMode)}
            className={`text-[11px] px-2 py-0.5 rounded border transition-all ${
              isClassReviewMode
                ? 'bg-amber-600/20 text-amber-300 border-amber-500/40 font-medium'
                : 'bg-[#0a0c12] text-slate-400 border-[#1f2638] hover:text-slate-200'
            }`}
            title="Step through classes one by one"
          >
            Review Mode
          </button>
        </div>

        {/* Stepper Review Navigation */}
        {isClassReviewMode && (
          <div className="bg-[#0a0c12] p-2 rounded-lg border border-amber-500/30 flex items-center justify-between">
            <button
              onClick={prevClass}
              className="p-1 hover:bg-[#181d2c] rounded text-slate-300 hover:text-white"
              title="Previous Class (A)"
            >
              <ChevronLeft size={16} />
            </button>

            <div className="text-center">
              <span className="text-sm font-bold text-white block">
                {classes[activeClassId]?.character || classes[activeClassId]?.name}
              </span>
              <span className="text-[10px] text-amber-400 font-mono">
                Class #{activeClassId} ({classes[activeClassId]?.name})
              </span>
            </div>

            <button
              onClick={nextClass}
              className="p-1 hover:bg-[#181d2c] rounded text-slate-300 hover:text-white"
              title="Next Class (D)"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}

        {/* Search Bar */}
        <div className="relative">
          <Search size={13} className="absolute left-2.5 top-2 text-slate-500" />
          <input
            type="text"
            placeholder="Search classes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#0a0c12] border border-[#1f2638] rounded-lg pl-7 pr-2 py-1 text-xs text-slate-200 focus:outline-none focus:border-blue-500 placeholder-slate-500"
          />
        </div>

        {selectedClasses.size > 0 && (
          <div className="flex items-center justify-between text-[10px] text-blue-400 bg-blue-500/10 px-2 py-1 rounded">
            <span>Filtering {selectedClasses.size} class(es)</span>
            <button onClick={clearClassFilter} className="underline hover:text-blue-300">
              Clear
            </button>
          </div>
        )}
      </div>

      {/* Classes List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {filteredClasses.length === 0 ? (
          <div className="p-4 text-center text-xs text-slate-500">
            No classes found matching "{searchTerm}"
          </div>
        ) : (
          filteredClasses.map(c => {
            const isActive = activeClassId === c.id;
            const isFiltered = selectedClasses.size === 0 || selectedClasses.has(c.id);
            const isReviewed = reviewedClasses.includes(c.id);
            const count = classCounts[c.id] || 0;
            const color = getClassColor(c.id, classes);

            return (
              <div
                key={c.id}
                onClick={() => {
                  setActiveClassId(c.id);
                  if (isClassReviewMode) setSingleClassFilter(c.id);
                }}
                className={`group flex items-center justify-between p-1.5 rounded-lg text-xs transition-all cursor-pointer border ${
                  isActive
                    ? 'bg-[#1a2133] border-blue-500/50 text-white shadow-sm'
                    : 'bg-transparent border-transparent hover:bg-[#151a28] text-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span 
                    className="w-2.5 h-2.5 rounded-full shrink-0 shadow-sm"
                    style={{ backgroundColor: color }}
                  />
                  <span className="font-bold text-xs shrink-0 text-slate-100 min-w-[20px]">
                    {c.character || c.name.slice(0, 2)}
                  </span>
                  <span className="text-slate-400 font-mono text-[11px] truncate">
                    #{c.id} {c.name}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {count > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-blue-600/30 text-blue-300 text-[10px] font-mono font-semibold">
                      {count}
                    </span>
                  )}

                  {/* Filter Eye Toggle */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleClassFilter(c.id);
                    }}
                    className={`p-1 rounded hover:bg-slate-700/50 transition-colors ${
                      selectedClasses.has(c.id) ? 'text-blue-400' : 'text-slate-500 opacity-0 group-hover:opacity-100'
                    }`}
                    title="Toggle Visibility Filter"
                  >
                    <Eye size={12} />
                  </button>

                  {/* Reviewed Mark */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleReviewedClass(c.id);
                    }}
                    className={`p-1 rounded transition-colors ${
                      isReviewed ? 'text-emerald-400' : 'text-slate-600 opacity-0 group-hover:opacity-100 hover:text-slate-300'
                    }`}
                    title="Mark Class Reviewed on this page"
                  >
                    <Check size={12} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
