export const AUTH_PORTAL_URL = "https://horizons-auth.lovable.app";
export const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;
export const SESSION_KEY = "horizons_app_session_started_at";
export const APP_SESSION_KEY = "horizons_app_session";
const AUTH_STORAGE_KEY = "horizons-auth";
let portalRedirectStarted = false;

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
    localStorage.removeItem(APP_SESSION_KEY);
    for (const k of Object.keys(localStorage)) {
      if (k === AUTH_STORAGE_KEY || k.startsWith(AUTH_STORAGE_KEY + "-") || (k.startsWith("sb-") && k.includes("auth-token"))) {
        localStorage.removeItem(k);
      }
    }
  } catch { /* ignore */ }
}

export function buildPortalRedirectUrl(returnUrl: string, forceReauth = false): string {
  const params = new URLSearchParams();
  if (forceReauth) params.set("force_reauth", "1");
  params.set("redirect_uri", returnUrl);
  return `${AUTH_PORTAL_URL}/?${params.toString()}`;
}

function currentReturnUrl(withPath: boolean): string {
  return withPath ? window.location.origin + window.location.pathname : window.location.origin;
}

export function redirectToPortal(withPath = true, forceReauth = false): void {
  if (portalRedirectStarted) return;
  portalRedirectStarted = true;
  window.location.replace(buildPortalRedirectUrl(currentReturnUrl(withPath), forceReauth));
}

/** Redirects guests to the portal; returns true when the caller may proceed. */
export function requireSignIn(userId: string | null | undefined): boolean {
  if (userId) return true;
  if (typeof window !== "undefined") redirectToPortalSignIn();
  return false;
}

/** Sign-in uses navigation rather than replacement so the portal can return normally. */
export function redirectToPortalSignIn(): void {
  window.location.href = buildPortalRedirectUrl(currentReturnUrl(true));
}
