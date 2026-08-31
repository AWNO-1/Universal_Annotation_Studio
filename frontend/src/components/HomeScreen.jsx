import React, { useState, useEffect } from 'react';
import { 
  FolderOpen, 
  Layers, 
  Sparkles, 
  CheckCircle2, 
  Settings, 
  Clock, 
  HardDrive, 
  ArrowRight,
  Plus,
  Trash2
} from 'lucide-react';
import { useAnnotation } from '../store/AnnotationContext';
import { api } from '../services/api';

export default function HomeScreen() {
  const { 
    setIsOpenFolderOpen, 
    setIsSettingsOpen, 
    modelStatus, 
    openFolder, 
    selectImage, 
    setProject, 
    setImages, 
    setClasses,
    deleteProject 
  } = useAnnotation();
  
  const [recentProjects, setRecentProjects] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(false);

  useEffect(() => {
    loadProjectsList();
  }, []);

  const loadProjectsList = async () => {
    try {
      setLoadingProjects(true);
      const list = await api.listProjects();
      setRecentProjects(list || []);
    } catch (err) {
      console.error("Failed to list projects:", err);
    } finally {
      setLoadingProjects(false);
    }
  };

  const handleResumeProject = async (p) => {
    try {
      const identifier = p.project_dir || p.id || p.name;
      const res = await api.loadRecentProject(identifier);
      if (res && res.active) {
        setProject(res);
        setImages(res.images || []);
        if (res.classes && res.classes.length > 0) setClasses(res.classes);
        if (res.images && res.images.length > 0) {
          selectImage(0, res.images);
        }
      }
    } catch (err) {
      alert(`Failed to load project: ${err.message}`);
    }
  };


  return (
    <div className="flex-1 h-full bg-[#0a0c12] flex items-center justify-center p-8 overflow-y-auto">
      <div className="max-w-4xl w-full space-y-8 my-auto">
        {/* Hero Branding */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 shadow-xl shadow-blue-500/20 text-white mb-2">
            <Layers size={32} />
          </div>
          <h1 className="text-3xl font-bold text-slate-100 tracking-tight">
            Universal YOLO Annotation Studio
          </h1>
          <p className="text-sm text-slate-400 max-w-xl mx-auto leading-relaxed">
            High-speed, 100% offline dataset annotation and YOLO auto-labeling studio for any language, OCR manuscript, or custom object detection project.
          </p>
        </div>

        {/* Action Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            onClick={() => setIsOpenFolderOpen(true)}
            className="group text-left p-6 bg-[#121622] hover:bg-[#161c2c] border border-[#20273a] hover:border-blue-500/50 rounded-2xl transition-all shadow-xl hover:shadow-blue-500/10 flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 group-hover:scale-110 transition-transform">
                <FolderOpen size={20} />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-100 group-hover:text-blue-300 transition-colors">
                  Open Images Folder
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Select a local folder containing images and your custom <span className="font-mono text-slate-300">classes.txt</span>.
                </p>
              </div>
            </div>
            <div className="mt-6 flex items-center gap-2 text-xs font-semibold text-blue-400">
              <span>Start Labeling</span>
              <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </div>
          </button>

          <button
            onClick={() => setIsSettingsOpen(true)}
            className="group text-left p-6 bg-[#121622] hover:bg-[#161c2c] border border-[#20273a] hover:border-indigo-500/50 rounded-2xl transition-all shadow-xl hover:shadow-indigo-500/10 flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 group-hover:scale-110 transition-transform">
                <Settings size={20} />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-100 group-hover:text-indigo-300 transition-colors">
                  Model & Classes Setup
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Load your custom YOLO weights (<span className="font-mono text-slate-300">.pt</span>) and verify classes alignment.
                </p>
              </div>
            </div>
            <div className="mt-6 flex items-center gap-2 text-xs font-semibold text-indigo-400">
              <span>Configure Weights</span>
              <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </div>
          </button>
        </div>

        {/* Saved Projects & Previous Work */}
        {recentProjects.length > 0 && (
          <div className="bg-[#121622] border border-[#1f2638] rounded-2xl p-5 space-y-3 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#1c2233] pb-3">
              <div className="flex items-center gap-2">
                <Clock size={16} className="text-blue-400" />
                <h2 className="text-sm font-semibold text-slate-200">
                  Saved Projects & Work History
                </h2>
              </div>
              <span className="text-[11px] text-slate-400 font-mono">
                {recentProjects.length} project(s) found
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-56 overflow-y-auto pr-1">
              {recentProjects.map((p, idx) => (
                <div 
                  key={idx}
                  onClick={() => handleResumeProject(p)}
                  className="p-3.5 bg-[#0a0c12] hover:bg-[#151a27] border border-[#1d2334] hover:border-blue-500/40 rounded-xl transition-all cursor-pointer flex items-center justify-between group"
                >
                  <div className="min-w-0 pr-2">
                    <h4 className="text-xs font-semibold text-slate-200 group-hover:text-blue-300 truncate">
                      {p.name}
                    </h4>
                    <p className="text-[11px] text-slate-400 font-mono truncate mt-0.5" title={p.image_folder}>
                      {p.image_folder}
                    </p>
                    <div className="flex items-center gap-3 text-[10px] text-slate-400 mt-2 font-mono">
                      <span>🖼️ {p.images?.length || 0} images</span>
                      <span className="text-emerald-400 font-semibold">
                        📦 {p.total_boxes_on_disk || p.stats?.total_boxes || 0} boxes
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={async (e) => {
                        e.stopPropagation();
                        await deleteProject(p.project_dir || p.id || p.name);
                        loadProjectsList();
                      }}
                      className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all"
                      title="Delete project"
                    >
                      <Trash2 size={13} />
                    </button>
                    <button 
                      onClick={() => handleResumeProject(p)}
                      className="px-2.5 py-1 bg-blue-600/20 hover:bg-blue-600 text-blue-300 hover:text-white text-xs rounded-lg transition-colors flex items-center gap-1 font-medium"
                    >
                      <span>Resume</span>
                      <ArrowRight size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

          </div>
        )}

        {/* Feature Highlights */}
        <div className="grid grid-cols-3 gap-4 text-center pt-2">
          <div className="p-3 rounded-xl bg-[#121622]/50 border border-[#1a1f2e]">
            <span className="text-xs font-semibold text-slate-200 block">✨ YOLO Auto-Label</span>
            <span className="text-[11px] text-slate-400 mt-0.5 block">High-density character & object pre-annotations</span>
          </div>
          <div className="p-3 rounded-xl bg-[#121622]/50 border border-[#1a1f2e]">
            <span className="text-xs font-semibold text-slate-200 block">✂️ Image Crop & Enhance</span>
            <span className="text-[11px] text-slate-400 mt-0.5 block">CV filters + BBox coordinate auto-shifting</span>
          </div>
          <div className="p-3 rounded-xl bg-[#121622]/50 border border-[#1a1f2e]">
            <span className="text-xs font-semibold text-slate-200 block">📦 Standard YOLO Export</span>
            <span className="text-[11px] text-slate-400 mt-0.5 block">Ready-to-train data.yaml with train/val/test splits</span>
          </div>
        </div>
      </div>
    </div>
  );
}
