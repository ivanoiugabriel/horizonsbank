// Portal presence configuration. Env vars take precedence; the constants
// below are the fallback defaults for the Horizons ecosystem.
export const PORTAL_FUNCTIONS_URL: string =
  (import.meta.env.VITE_PORTAL_FUNCTIONS_URL as string | undefined) ??
  "https://kzklkuqxylvqzjssjjiw.supabase.co/functions/v1";

export const SITE_CODE: string =
  (import.meta.env.VITE_SITE_CODE as string | undefined) ?? "arena";
