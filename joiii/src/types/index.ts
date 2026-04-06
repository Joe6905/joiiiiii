export type TechStack = 'HTML' | 'CSS' | 'JavaScript' | 'TypeScript' | 'React' | 'Vue' | 'Svelte' | 'Next.js' | 'Unknown';

export type DeploymentPlatform = 'vercel' | 'netlify' | 'github-pages' | 'custom' | null;

export type AppStatus = 'deployed' | 'not-deployed' | 'loading';

export interface GitHubRepo {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  clone_url: string;
  homepage: string | null;
  language: string | null;
  topics: string[];
  stargazers_count: number;
  updated_at: string;
  default_branch: string;
  visibility: string;
}

export interface JoiApp {
  id: string;
  name: string;
  description: string;
  repoUrl: string;
  deployedUrl: string | null;
  platform: DeploymentPlatform;
  techStack: TechStack[];
  language: string | null;
  stars: number;
  updatedAt: string;
  status: AppStatus;
  pinned: boolean;
  favicon: string | null;
  iconColor: string;
  iconEmoji: string;
  topics: string[];
  source: 'github' | 'manual' | 'local';
  githubFullName?: string;
}

export interface GitHubUser {
  login: string;
  name: string | null;
  avatar_url: string;
  public_repos: number;
  followers: number;
}

export interface WindowState {
  id: string;
  appId: string;
  title: string;
  icon: string | null;
  isMinimized: boolean;
  isMaximized: boolean;
  zIndex: number;
  position: { x: number; y: number };
  size: { width: number | string; height: number | string };
}

export interface AppStore {
  apps: JoiApp[];
  token: string | null;
  netlifyToken: string | null;
  user: GitHubUser | null;
  isLoading: boolean;
  error: string | null;
  searchQuery: string;
  filterTech: TechStack | 'all';
  filterStatus: AppStatus | 'all';
  activeApp: JoiApp | null; // Keep for backward compatibility or single modal if needed
  windows: WindowState[];
  
  setToken: (token: string) => void;
  clearToken: () => void;
  setNetlifyToken: (token: string | null) => void;
  setUser: (user: GitHubUser | null) => void;
  addApp: (app: JoiApp) => void;
  updateApp: (id: string, updates: Partial<JoiApp>) => void;
  removeApp: (id: string) => void;
  togglePin: (id: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setSearchQuery: (query: string) => void;
  setFilterTech: (tech: TechStack | 'all') => void;
  setFilterStatus: (status: AppStatus | 'all') => void;
  setActiveApp: (app: JoiApp | null) => void;
  importGitHubRepos: (repos: GitHubRepo[]) => void;
  reorderApps: (fromIndex: number, toIndex: number) => void;

  // Window Management
  openWindow: (app: JoiApp) => void;
  closeWindow: (id: string) => void;
  minimizeWindow: (id: string) => void;
  maximizeWindow: (id: string) => void;
  focusWindow: (id: string) => void;
  updateWindow: (id: string, updates: Partial<WindowState>) => void;
}
