/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
  readonly VITE_API_PROXY_TARGET?: string
  readonly VITE_HOS_PLATFORM_URL?: string
  readonly VITE_SSO_CLIENT_ID?: string
  readonly VITE_SSO_REDIRECT_URI?: string
  readonly VITE_SSO_EXCHANGE_URL?: string
  readonly VITE_DEFAULT_DEMO_MODE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
