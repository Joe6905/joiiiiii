import { useState, useEffect, useCallback } from 'react';
import { Menu, Maximize2, Minimize2, X, Loader2 } from 'lucide-react';
import useStore from './store';
import TokenInput from './components/TokenInput';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import ImportDialog from './components/ImportDialog';
import LocalDeployDialog from './components/LocalDeployDialog';
import WindowManager from './components/WindowManager';
import { fetchGitHubUser, fetchAllUserRepos } from './api/github';

export default function App() {
  const { token, user, windows, focusWindow, closeWindow, updateWindow, setToken, setUser, importGitHubRepos, setNetlifyToken } = useStore();
  const [showImport, setShowImport] = useState(false);
  const [showLocalDeploy, setShowLocalDeploy] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isAutoConnecting, setIsAutoConnecting] = useState(false);

  // Auto-connect if tokens are provided via environment variables
  useEffect(() => {
    const envGithubToken = import.meta.env.VITE_GITHUB_TOKEN;
    const envNetlifyToken = import.meta.env.VITE_NETLIFY_TOKEN;

    if (envNetlifyToken) {
      setNetlifyToken(envNetlifyToken);
    }

    if (envGithubToken && (!token || !user)) {
      const connect = async () => {
        setIsAutoConnecting(true);
        try {
          const user = await fetchGitHubUser(envGithubToken);
          setUser(user);
          setToken(envGithubToken);
          const repos = await fetchAllUserRepos(envGithubToken);
          importGitHubRepos(repos);
        } catch (err) {
          console.error('Auto-connect failed:', err);
        } finally {
          setIsAutoConnecting(false);
        }
      };
      connect();
    }
  }, [token, user, setToken, setUser, importGitHubRepos, setNetlifyToken]);

  const activeWindow = [...windows].sort((a, b) => b.zIndex - a.zIndex)[0];

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable full-screen mode: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setShowImport(true);
      }
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'D') {
        e.preventDefault();
        setShowLocalDeploy(true);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  if (isAutoConnecting) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-void grid-noise">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-br from-accent to-accent-cyan mb-6 glow-accent animate-pulse">
            <span className="text-3xl">⚡</span>
          </div>
          <h1 className="text-2xl font-display font-bold text-white mb-2">Connecting to GitHub...</h1>
          <p className="text-white/40 text-sm">Authenticating with your environment token</p>
          <div className="mt-8 flex justify-center">
            <Loader2 className="w-6 h-6 text-accent animate-spin" />
          </div>
        </div>
      </div>
    );
  }

  if (!token) {
    return <TokenInput />;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-void grid-noise relative">
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <div className={`fixed inset-y-0 left-0 z-40 w-64 transform transition-transform duration-300 ease-in-out lg:relative lg:translate-x-0 ${
        isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        <Sidebar
          onClose={() => setIsSidebarOpen(false)}
        />
      </div>

      <main className="flex-1 flex flex-col overflow-hidden w-full transition-all duration-300">
        <header className="flex items-center justify-between px-4 lg:px-6 py-4 border-b border-white/10 flex-shrink-0">
          <div className="flex items-center gap-4 flex-1 min-w-0">
            <div className="flex items-center gap-3 flex-shrink-0">
              <button 
                onClick={() => setIsSidebarOpen(true)}
                className="p-2 rounded-xl bg-white/5 border border-white/10 text-white/60 lg:hidden"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <h1 className="font-display font-bold text-white text-lg lg:text-xl">Dashboard</h1>
                <p className="text-white/30 text-[10px] lg:text-xs font-body">Your personal app workspace</p>
              </div>
            </div>

            {/* Recent Apps (Icons Only) */}
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-none px-4 border-l border-white/10">
              {windows.map(win => (
                <div
                  key={win.id}
                  onClick={() => {
                    focusWindow(win.id);
                    if (win.isMinimized) updateWindow(win.id, { isMinimized: false });
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      focusWindow(win.id);
                      if (win.isMinimized) updateWindow(win.id, { isMinimized: false });
                    }
                  }}
                  className={`relative flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-200 border group cursor-pointer ${
                    activeWindow?.id === win.id 
                      ? 'bg-accent/20 border-accent/40 text-accent' 
                      : 'bg-white/5 border-white/10 text-white/40 hover:bg-white/10 hover:text-white'
                  }`}
                  title={win.title}
                >
                  <div className="w-6 h-6 rounded flex items-center justify-center text-xs bg-white/10">
                    {win.icon ? <img src={win.icon} alt="" className="w-4 h-4 object-contain" /> : '🚀'}
                  </div>
                  
                  <button 
                    onClick={(e) => { e.stopPropagation(); closeWindow(win.id); }}
                    className="absolute -top-1 -right-1 p-0.5 rounded-full bg-void border border-white/10 text-white/20 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity z-10"
                  >
                    <X className="w-2 h-2" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 lg:gap-3 flex-shrink-0">
            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-xl bg-white/5 border border-white/10 text-white/60 hover:bg-white/10 hover:text-white transition-all"
              title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
            >
              {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
            </button>

            <button
              onClick={() => setShowLocalDeploy(true)}
              className="hidden sm:flex items-center gap-2 px-3 lg:px-4 py-2 rounded-xl bg-accent-cyan/15 border border-accent-cyan/30 text-accent-cyan hover:bg-accent-cyan/25 transition-all text-xs lg:text-sm font-display font-semibold"
            >
              ⚡ Auto Deploy
            </button>
            <button
              onClick={() => setShowImport(true)}
              className="btn-primary text-xs lg:text-sm px-3 lg:px-4 py-2"
            >
              + Import
            </button>
          </div>
        </header>

        <Dashboard onOpenImport={() => setShowImport(true)} />
      </main>

      <WindowManager />

      {showImport && <ImportDialog onClose={() => setShowImport(false)} />}
      {showLocalDeploy && <LocalDeployDialog onClose={() => setShowLocalDeploy(false)} />}
    </div>
  );
}
