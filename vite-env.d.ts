/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
  readonly VITE_USER_HASH_SALT: string;
  readonly VITE_CLERK_PUBLISHABLE_KEY: string;
  readonly VITE_OPENROUTER_API_KEY: string;
  readonly VITE_RATE_LIMIT_HOURLY: string;
  readonly VITE_RATE_LIMIT_DAILY: string;
  readonly VITE_RATE_LIMIT_MONTHLY: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
