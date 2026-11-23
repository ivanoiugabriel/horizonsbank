export const AUTH_PORTAL_URL = "https://horizons-auth.lovable.app";
export const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;
export const SESSION_KEY = "horizons_app_session_started_at";
const AUTH_STORAGE_KEY = "horizons-auth";

/** Pure rule: true when the local app session is missing or older than 8h. */
export function isSessionExpired(startedAt: number, now: number): boolean {
  return !startedAt || now - startedAt >= SESSION_DURATION_MS;
}

export function hasSsoCallbackParams(): boolean {
  if (typeof window === "undefined") return false;
  const q = new URLSearchParams(window.location.search);
  const h = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  return ["access_token", "refresh_token", "code"].some((k) => q.has(k) || h.has(k));
}

export function markSessionStartIfMissing(): void {
  try {
    if (!localStorage.getItem(SESSION_KEY)) localStorage.setItem(SESSION_KEY, Date.now().toString());
  } catch { /* ignore */ }
}

export function getSessionStartedAt(): number {
  try { return Number(localStorage.getItem(SESSION_KEY)) || 0; } catch { return 0; }
}

/** Clears only local app/session storage — never revokes the central SSO session. */
export function clearLocalSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
    for (const k of Object.keys(localStorage)) {
      if (k === AUTH_STORAGE_KEY || k.startsWith(AUTH_STORAGE_KEY + "-") || (k.startsWith("sb-") && k.includes("auth-token"))) {
        localStorage.removeItem(k);
      }
    }
  } catch { /* ignore */ }
}

export function redirectToPortal(withPath = true): void {
  const target = withPath ? window.location.origin + window.location.pathname : window.location.origin;
  window.location.replace(`${AUTH_PORTAL_URL}/?redirect_uri=${encodeURIComponent(target)}`);
}
