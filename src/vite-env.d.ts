/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Sandbox API base URL. Public: anything prefixed VITE_ ships in the bundle. */
  readonly VITE_API_BASE_URL: string
  readonly VITE_ENABLE_SIMULATION?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
