interface ImportMetaEnv {
  readonly DEV: boolean;
  readonly VITE_API_URL?: string;
  /** Live-updates WebSocket base, e.g. wss://api.example.com. Defaults to the API URL. */
  readonly VITE_WS_URL?: string;
  readonly VITE_ADMIN_TEST_LOGIN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
