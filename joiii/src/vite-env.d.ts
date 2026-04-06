/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_GITHUB_TOKEN: string
  readonly VITE_NETLIFY_TOKEN: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
