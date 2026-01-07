/// <reference types="vite/client" />

declare const __APP_VERSION__: string;

interface ImportMetaEnv {
  readonly WEB_API_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
