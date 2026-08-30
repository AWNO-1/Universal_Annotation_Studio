import React from 'react';
import { AnnotationProvider, useAnnotation } from './store/AnnotationContext';
import Header from './components/Header';
import Toolbar from './components/Toolbar';
import ClassPanel from './components/ClassPanel';
import ImageList from './components/ImageList';
import AnnotationCanvas from './components/AnnotationCanvas';
import BoxDetailsPanel from './components/BoxDetailsPanel';
import SettingsModal from './components/SettingsModal';
import ExportModal from './components/ExportModal';
import OpenFolderModal from './components/OpenFolderModal';
import HomeScreen from './components/HomeScreen';

function StudioApp() {
  const { project, images } = useAnnotation();

  const isProjectLoaded = project && project.active && images.length > 0;

  return (
    <div className="flex flex-col h-screen w-screen bg-[#0a0c12] text-slate-100 overflow-hidden">
      {/* Top Header */}
      <Header />

      {isProjectLoaded ? (
        <>
          {/* Main Workspace */}
          <div className="flex flex-1 overflow-hidden relative">
            {/* Left: Classes Registry & Review Stepper */}
            <ClassPanel />

            {/* Center Canvas Area */}
            <div className="flex-1 flex flex-col h-full overflow-hidden relative">
              <Toolbar />
              <AnnotationCanvas />
              <BoxDetailsPanel />
            </div>

            {/* Right: Images Explorer */}
            <ImageList />
          </div>
        </>
      ) : (
        <HomeScreen />
      )}

      {/* Modals */}
      <SettingsModal />
      <ExportModal />
      <OpenFolderModal />
    </div>
  );
}

export default function App() {
  return (
    <AnnotationProvider>
      <StudioApp />
    </AnnotationProvider>
  );
}
