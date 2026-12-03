/// <reference types="vite/client" />

// Browser code receives no secrets: every API key is read by the server (server/genesisApi.ts).
interface ImportMetaEnv {}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
