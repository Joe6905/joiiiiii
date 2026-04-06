import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AppStore, JoiApp, GitHubRepo, GitHubUser, TechStack, AppStatus, WindowState } from '../types';
import { repoToApp, isWebRepo } from '../utils';

const useStore = create<AppStore>()(
  persist(
    (set, get) => ({
      apps: [],
      token: import.meta.env.VITE_GITHUB_TOKEN || null,
      netlifyToken: import.meta.env.VITE_NETLIFY_TOKEN || null,
      user: null,
      isLoading: false,
      error: null,
      searchQuery: '',
      filterTech: 'all',
      filterStatus: 'all',
      activeApp: null,
      windows: [],

      setToken: (token: string) => set({ token }),
      clearToken: () => set({ token: null, user: null }),
      setNetlifyToken: (netlifyToken: string | null) => set({ netlifyToken }),
      setUser: (user: GitHubUser | null) => set({ user }),

      addApp: (app: JoiApp) =>
        set(state => ({
          apps: state.apps.some(a => a.id === app.id)
            ? state.apps
            : [app, ...state.apps],
        })),

      updateApp: (id: string, updates: Partial<JoiApp>) =>
        set(state => ({
          apps: state.apps.map(app =>
            app.id === id ? { ...app, ...updates } : app
          ),
        })),

      removeApp: (id: string) =>
        set(state => ({ apps: state.apps.filter(app => app.id !== id) })),

      togglePin: (id: string) =>
        set(state => ({
          apps: state.apps.map(app =>
            app.id === id ? { ...app, pinned: !app.pinned } : app
          ),
        })),

      setLoading: (isLoading: boolean) => set({ isLoading }),
      setError: (error: string | null) => set({ error }),
      setSearchQuery: (searchQuery: string) => set({ searchQuery }),
      setFilterTech: (filterTech: TechStack | 'all') => set({ filterTech }),
      setFilterStatus: (filterStatus: AppStatus | 'all') => set({ filterStatus }),
      setActiveApp: (activeApp: JoiApp | null) => set({ activeApp }),

      openWindow: (app: JoiApp) => {
        const existing = get().windows.find(w => w.appId === app.id);
        if (existing) {
          get().focusWindow(existing.id);
          if (existing.isMinimized) {
            get().updateWindow(existing.id, { isMinimized: false });
          }
          return;
        }

        const maxZ = Math.max(0, ...get().windows.map(w => w.zIndex));
        const newWindow = {
          id: Math.random().toString(36).substr(2, 9),
          appId: app.id,
          title: app.name,
          icon: app.favicon,
          isMinimized: false,
          isMaximized: false,
          zIndex: maxZ + 1,
          position: { x: 100 + get().windows.length * 30, y: 100 + get().windows.length * 30 },
          size: { width: 800, height: 600 },
        };
        set(state => ({ windows: [...state.windows, newWindow] }));
      },

      closeWindow: (id: string) =>
        set(state => ({ windows: state.windows.filter(w => w.id !== id) })),

      minimizeWindow: (id: string) =>
        set(state => ({
          windows: state.windows.map(w =>
            w.id === id ? { ...w, isMinimized: true } : w
          ),
        })),

      maximizeWindow: (id: string) =>
        set(state => ({
          windows: state.windows.map(w =>
            w.id === id ? { ...w, isMaximized: !w.isMaximized } : w
          ),
        })),

      focusWindow: (id: string) => {
        const maxZ = Math.max(0, ...get().windows.map(w => w.zIndex));
        set(state => ({
          windows: state.windows.map(w =>
            w.id === id ? { ...w, zIndex: maxZ + 1 } : w
          ),
        }));
      },

      updateWindow: (id: string, updates: Partial<WindowState>) =>
        set(state => ({
          windows: state.windows.map(w =>
            w.id === id ? { ...w, ...updates } : w
          ),
        })),

      importGitHubRepos: (repos: GitHubRepo[]) => {
        const webRepos = repos.filter(r => {
          const app = repoToApp(r);
          return isWebRepo(app.techStack);
        });

        const newApps = webRepos.map(repoToApp);
        const existing = get().apps;

        const merged = [...existing];
        for (const newApp of newApps) {
          const idx = merged.findIndex(a => a.id === newApp.id);
          if (idx >= 0) {
            merged[idx] = { ...merged[idx], ...newApp, pinned: merged[idx].pinned };
          } else {
            merged.push(newApp);
          }
        }

        set({ apps: merged });
      },

      reorderApps: (fromIndex: number, toIndex: number) => {
        const apps = [...get().apps];
        const [moved] = apps.splice(fromIndex, 1);
        apps.splice(toIndex, 0, moved);
        set({ apps });
      },
    }),
    {
      name: 'joi-tools-storage',
      partialize: (state) => ({
        apps: state.apps,
        token: state.token,
        netlifyToken: state.netlifyToken,
        user: state.user,
      }),
    }
  )
);

export default useStore;
