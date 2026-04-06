import { useState, useRef } from 'react';
import { motion, useDragControls, AnimatePresence } from 'framer-motion';
import { X, Minus, Maximize2, Minimize2, ExternalLink, RefreshCw, AlertTriangle, Loader2, Monitor, Smartphone } from 'lucide-react';
import useStore from '../store';
import type { WindowState, JoiApp } from '../types';

interface WindowProps {
  window: WindowState;
  app: JoiApp;
}

export default function Window({ window: win, app }: WindowProps) {
  const { windows, closeWindow, minimizeWindow, maximizeWindow, focusWindow, updateWindow } = useStore();
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const dragControls = useDragControls();

  const handleReload = () => {
    setIsLoading(true);
    setHasError(false);
    setReloadKey(k => k + 1);
  };

  const handleIframeLoad = () => {
    setIsLoading(false);
    setHasError(false);
  };

  const handleIframeError = () => {
    setIsLoading(false);
    setHasError(true);
  };

  if (win.isMinimized) return null;

  const isMaximized = win.isMaximized;

  const handleResize = (e: React.PointerEvent, direction: string) => {
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const startWidth = typeof win.size.width === 'number' ? win.size.width : 800;
    const startHeight = typeof win.size.height === 'number' ? win.size.height : 600;
    const startPosX = win.position.x;
    const startPosY = win.position.y;

    const onMouseMove = (moveEvent: PointerEvent) => {
      let newWidth = startWidth;
      let newHeight = startHeight;
      let newPosX = startPosX;
      let newPosY = startPosY;

      if (direction.includes('e')) {
        newWidth = Math.max(400, startWidth + (moveEvent.clientX - startX));
      }
      if (direction.includes('s')) {
        newHeight = Math.max(300, startHeight + (moveEvent.clientY - startY));
      }
      if (direction.includes('w')) {
        const deltaX = moveEvent.clientX - startX;
        newWidth = Math.max(400, startWidth - deltaX);
        if (newWidth > 400) newPosX = startPosX + deltaX;
      }
      if (direction.includes('n')) {
        const deltaY = moveEvent.clientY - startY;
        newHeight = Math.max(300, startHeight - deltaY);
        if (newHeight > 300) newPosY = startPosY + deltaY;
      }

      updateWindow(win.id, { 
        size: { width: newWidth, height: newHeight },
        position: { x: newPosX, y: newPosY }
      });
    };

    const onMouseUp = () => {
      window.removeEventListener('pointermove', onMouseMove);
      window.removeEventListener('pointerup', onMouseUp);
    };

    window.addEventListener('pointermove', onMouseMove);
    window.addEventListener('pointerup', onMouseUp);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{
          opacity: 1,
          scale: 1,
          y: 0,
          top: isMaximized ? 0 : win.position.y,
          left: isMaximized ? 0 : win.position.x,
          width: isMaximized ? '100%' : win.size.width,
          height: isMaximized ? '100%' : win.size.height,
          zIndex: win.zIndex,
        }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className={`fixed flex flex-col bg-void border border-white/10 shadow-2xl overflow-hidden pointer-events-auto ${
          isMaximized ? 'rounded-0' : 'rounded-2xl'
        }`}
        onPointerDown={() => focusWindow(win.id)}
      >
        {/* Window Header (macOS style) */}
        <div 
          className="flex items-center gap-3 px-4 py-2 bg-white/5 border-b border-white/10 flex-shrink-0 cursor-grab active:cursor-grabbing select-none"
          onPointerDown={(e) => {
            if (!isMaximized) dragControls.start(e);
          }}
        >
          {/* macOS Traffic Lights */}
          <div className="flex items-center gap-2 mr-2">
            <button
              onClick={(e) => { e.stopPropagation(); closeWindow(win.id); }}
              className="w-3 h-3 rounded-full bg-[#ff5f56] hover:bg-[#ff5f56]/80 flex items-center justify-center group relative"
            >
              <X className="w-2 h-2 text-black/50 opacity-0 group-hover:opacity-100" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); minimizeWindow(win.id); }}
              className="w-3 h-3 rounded-full bg-[#ffbd2e] hover:bg-[#ffbd2e]/80 flex items-center justify-center group relative"
            >
              <Minus className="w-2 h-2 text-black/50 opacity-0 group-hover:opacity-100" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); maximizeWindow(win.id); }}
              className="w-3 h-3 rounded-full bg-[#27c93f] hover:bg-[#27c93f]/80 flex items-center justify-center group relative"
            >
              {isMaximized ? (
                <Minimize2 className="w-2 h-2 text-black/50 opacity-0 group-hover:opacity-100" />
              ) : (
                <Maximize2 className="w-2 h-2 text-black/50 opacity-0 group-hover:opacity-100" />
              )}
            </button>
          </div>

          {/* App Title */}
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className="w-5 h-5 rounded-md flex items-center justify-center text-[10px] flex-shrink-0" style={{ background: `${app.iconColor}25` }}>
              {app.favicon ? <img src={app.favicon} alt="" className="w-3 h-3 object-contain" /> : app.iconEmoji}
            </div>
            <span className="font-display font-semibold text-white/70 text-xs truncate">{app.name}</span>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1">
            <button onClick={handleReload} className="p-1.5 rounded-md hover:bg-white/5 text-white/40 hover:text-white transition-colors">
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            <button 
              onClick={() => setIsMobile(!isMobile)} 
              className={`p-1.5 rounded-md transition-colors ${isMobile ? 'bg-accent/20 text-accent' : 'hover:bg-white/5 text-white/40 hover:text-white'}`}
            >
              {isMobile ? <Smartphone className="w-3.5 h-3.5" /> : <Monitor className="w-3.5 h-3.5" />}
            </button>
            <button onClick={() => window.open(app.deployedUrl!, '_blank')} className="p-1.5 rounded-md hover:bg-white/5 text-white/40 hover:text-white transition-colors">
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 relative overflow-hidden bg-black flex items-center justify-center">
          {isLoading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-void z-10">
              <Loader2 className="w-8 h-8 text-accent animate-spin" />
            </div>
          )}

          {hasError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-void z-10 p-6 text-center">
              <AlertTriangle className="w-12 h-12 text-red-400 mb-2" />
              <p className="text-white font-semibold">Failed to load app</p>
              <button onClick={handleReload} className="btn-primary text-xs px-4 py-2">Retry</button>
            </div>
          )}

          <div className={`h-full transition-all duration-300 ${isMobile ? 'w-[390px] shadow-2xl border-x border-white/10' : 'w-full'}`}>
            <iframe
              ref={iframeRef}
              key={reloadKey}
              src={app.deployedUrl!}
              className="w-full h-full"
              onLoad={handleIframeLoad}
              onError={handleIframeError}
              title={app.name}
              allow="accelerometer; camera; encrypted-media; geolocation; gyroscope; microphone; payment"
              sandbox="allow-forms allow-modals allow-popups allow-presentation allow-scripts allow-same-origin allow-top-navigation-by-user-activation"
            />
          </div>
        </div>

        {/* Resize Handles (only if not maximized) */}
        {!isMaximized && (
          <>
            <div className="absolute top-0 left-0 w-full h-1 cursor-ns-resize z-20" onPointerDown={(e) => handleResize(e, 'n')} />
            <div className="absolute bottom-0 left-0 w-full h-1 cursor-ns-resize z-20" onPointerDown={(e) => handleResize(e, 's')} />
            <div className="absolute left-0 top-0 h-full w-1 cursor-ew-resize z-20" onPointerDown={(e) => handleResize(e, 'w')} />
            <div className="absolute right-0 top-0 h-full w-1 cursor-ew-resize z-20" onPointerDown={(e) => handleResize(e, 'e')} />
            
            <div className="absolute top-0 left-0 w-2 h-2 cursor-nw-resize z-30" onPointerDown={(e) => handleResize(e, 'nw')} />
            <div className="absolute top-0 right-0 w-2 h-2 cursor-ne-resize z-30" onPointerDown={(e) => handleResize(e, 'ne')} />
            <div className="absolute bottom-0 left-0 w-2 h-2 cursor-sw-resize z-30" onPointerDown={(e) => handleResize(e, 'sw')} />
            <div className="absolute bottom-0 right-0 w-2 h-2 cursor-se-resize z-30" onPointerDown={(e) => handleResize(e, 'se')} />
          </>
        )}

        {/* Drag constraints */}
        <motion.div
          drag={!isMaximized}
          dragControls={dragControls}
          dragListener={false}
          dragMomentum={false}
          onDragEnd={(_, info) => {
            const SNAP_THRESHOLD = 20;
            const startX = win.position.x + info.offset.x;
            const startY = win.position.y + info.offset.y;

            const viewportWidth = window.innerWidth;
            const viewportHeight = window.innerHeight;
            const winWidth = typeof win.size.width === 'number' ? win.size.width : 800;
            const winHeight = typeof win.size.height === 'number' ? win.size.height : 600;

            let bestSnapX = startX;
            let minDiffX = SNAP_THRESHOLD;

            let bestSnapY = startY;
            let minDiffY = SNAP_THRESHOLD;

            const checkSnapX = (val: number) => {
              const diff = Math.abs(startX - val);
              if (diff < minDiffX) {
                minDiffX = diff;
                bestSnapX = val;
              }
            };

            const checkSnapY = (val: number) => {
              const diff = Math.abs(startY - val);
              if (diff < minDiffY) {
                minDiffY = diff;
                bestSnapY = val;
              }
            };

            // Screen edges
            checkSnapX(0);
            checkSnapX(viewportWidth - winWidth);
            checkSnapY(0);
            checkSnapY(viewportHeight - winHeight);

            // Other windows
            const otherWindows = windows.filter(w => w.id !== win.id && !w.isMinimized);
            for (const other of otherWindows) {
              const otherWidth = typeof other.size.width === 'number' ? other.size.width : 800;
              const otherHeight = typeof other.size.height === 'number' ? other.size.height : 600;

              checkSnapX(other.position.x);
              checkSnapX(other.position.x + otherWidth);
              checkSnapX(other.position.x - winWidth);
              checkSnapX(other.position.x + otherWidth - winWidth);

              checkSnapY(other.position.y);
              checkSnapY(other.position.y + otherHeight);
              checkSnapY(other.position.y - winHeight);
              checkSnapY(other.position.y + otherHeight - winHeight);
            }

            updateWindow(win.id, {
              position: { x: bestSnapX, y: bestSnapY },
            });
          }}
          className="hidden"
        />
      </motion.div>
    </AnimatePresence>
  );
}
