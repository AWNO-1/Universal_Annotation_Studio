import React, { useState } from 'react';
import { 
  Image as ImageIcon, 
  Search, 
  CheckCircle2, 
  Clock, 
  Sparkles, 
  Play, 
  Trash2,
  Filter 
} from 'lucide-react';
import { useAnnotation } from '../store/AnnotationContext';
import { api } from '../services/api';

export default function ImageList() {
  const {
    images,
    currentImageIndex,
    selectImage,
    deleteImage,
    runAutoLabelAll,
    batchProgress,
    imageTimestamp,
    modelStatus,
    loading
  } = useAnnotation();


  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const filteredImages = images.filter(img => {
    if (searchTerm && !img.filename.toLowerCase().includes(searchTerm.toLowerCase())) {
      return false;
    }
    if (statusFilter !== 'ALL' && img.status !== statusFilter) {
      return false;
    }
    return true;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'REVIEWED':
        return (
          <span className="flex items-center gap-1 text-[10px] text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded font-mono">
            <CheckCircle2 size={10} /> Reviewed
          </span>
        );
      case 'IN_REVIEW':
        return (
          <span className="flex items-center gap-1 text-[10px] text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded font-mono">
            <Clock size={10} /> Edited
          </span>
        );
      case 'PRE_ANNOTATED':
        return (
          <span className="flex items-center gap-1 text-[10px] text-blue-400 bg-blue-500/10 px-1.5 py-0.5 rounded font-mono">
            <Sparkles size={10} /> Auto
          </span>
        );
      default:
        return (
          <span className="text-[10px] text-slate-500 bg-slate-800/50 px-1.5 py-0.5 rounded font-mono">
            Unlabeled
          </span>
        );
    }
  };

  return (
    <aside className="w-64 bg-[#121622] border-l border-[#1f2638] flex flex-col h-full select-none z-10">
      {/* Header */}
      <div className="p-3 border-b border-[#1f2638] space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <ImageIcon size={14} className="text-blue-400" />
            <span className="font-semibold text-xs text-slate-200">Image Explorer</span>
          </div>
          <span className="text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded font-mono">
            {images.length} images
          </span>
        </div>

        {/* Search */}
        <div className="relative">
          <Search size={13} className="absolute left-2.5 top-2 text-slate-500" />
          <input
            type="text"
            placeholder="Filter images..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#0a0c12] border border-[#1f2638] rounded-lg pl-7 pr-2 py-1 text-xs text-slate-200 focus:outline-none focus:border-blue-500 placeholder-slate-500"
          />
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-1">
          {['ALL', 'UNANNOTATED', 'PRE_ANNOTATED', 'REVIEWED'].map(st => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`flex-1 py-1 rounded text-[10px] font-mono transition-colors ${
                statusFilter === st
                  ? 'bg-blue-600/30 text-blue-300 font-semibold'
                  : 'bg-[#0a0c12] text-slate-500 hover:text-slate-300'
              }`}
            >
              {st === 'ALL' ? 'All' : st === 'UNANNOTATED' ? 'Raw' : st === 'PRE_ANNOTATED' ? 'Auto' : 'Done'}
            </button>
          ))}
        </div>
      </div>

      {/* Images List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
        {filteredImages.length === 0 ? (
          <div className="p-4 text-center text-xs text-slate-500">
            No images match the criteria
          </div>
        ) : (
          filteredImages.map((img, idx) => {
            const isSelected = images[currentImageIndex]?.id === img.id;
            return (
              <div
                key={img.id}
                onClick={() => selectImage(images.findIndex(i => i.id === img.id))}
                className={`p-2 rounded-xl border transition-all cursor-pointer flex items-center gap-3 ${
                  isSelected
                    ? 'bg-[#1a2236] border-blue-500/60 shadow-lg shadow-blue-500/5 text-white'
                    : 'bg-[#0a0c12] border-[#1d2334] hover:bg-[#141926] text-slate-300'
                }`}
              >
                {/* Thumbnail */}
                <div className="w-12 h-12 rounded-lg bg-[#141824] border border-[#20273a] overflow-hidden shrink-0 flex items-center justify-center">
                  <img
                    src={`${api.getImageThumbnailUrl(img.id)}?t=${imageTimestamp}`}
                    alt={img.filename}
                    className="w-full h-full object-cover"
                    loading="lazy"
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-xs text-slate-200 truncate" title={img.filename}>
                      {img.filename}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteImage(img.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded transition-all"
                      title="Remove image from project"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                  
                  <div className="flex items-center justify-between mt-1">
                    {getStatusBadge(img.status)}
                    
                    {img.annotation_count > 0 && (
                      <span className="text-[10px] font-mono text-blue-400 font-semibold">
                        {img.annotation_count} boxes
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>


      {/* Batch Auto-Label Footer */}
      <div className="p-3 border-t border-[#1f2638] bg-[#0a0c12]">
        <button
          onClick={runAutoLabelAll}
          disabled={images.length === 0 || modelStatus?.is_blocked || batchProgress.running}
          className="w-full py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-xl text-xs font-semibold shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2 transition-all"
        >
          {batchProgress.running ? (
            <>
              <span className="animate-spin">⟳</span>
              <span>Processing ({batchProgress.current}/{batchProgress.total})...</span>
            </>
          ) : (
            <>
              <Play size={13} />
              <span>Batch Auto-Label All Images</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
