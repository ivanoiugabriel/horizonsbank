import { supabase, authClient } from "@/lib/supabase";
import { PORTAL_FUNCTIONS_URL, SITE_CODE } from "@/lib/portalConfig";

// ── Configuration (easy to change) ──────────────────────────────────────────
export const HEARTBEAT_SECONDS = 60;
export const ACTIVE_WINDOW_MINUTES = 5;
export const IDLE_TIMEOUT_MINUTES = 20;
export const IDLE_WARNING_MINUTES = 5;

// ── Internal constants ──────────────────────────────────────────────────────
const LAST_ACTIVITY_KEY = "portal_presence_last_activity";
const LAST_HEARTBEAT_KEY = "portal_presence_last_heartbeat";
const NOT_STAFF_PREFIX = "portal_presence_not_staff:";
const HEARTBEAT_SKIP_SECONDS = 50;
export const MAX_CONSECUTIVE_FAILURES = 5;

export function isPresenceConfigured(): boolean {
  return Boolean(PORTAL_FUNCTIONS_URL && SITE_CODE);
}

// ── Shared activity timestamp (all tabs of this site) ───────────────────────
export function getLastActivity(): number {
  try {
    const raw = localStorage.getItem(LAST_ACTIVITY_KEY);
    const n = raw ? Number(raw) : 0;
    return Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}

export function markActivity(now: number = Date.now()): void {
  try {
    localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
  } catch {
    /* storage unavailable — ignore */
  }
}

// ── Staff gating (per browser session, per user) ────────────────────────────
export function isMarkedNotStaff(userId: string): boolean {
  try {
    return sessionStorage.getItem(NOT_STAFF_PREFIX + userId) === "1";
  } catch {
    return false;
  }
}

function markNotStaff(userId: string): void {
  try {
    sessionStorage.setItem(NOT_STAFF_PREFIX + userId, "1");
  } catch {
    /* ignore */
  }
}

// ── Heartbeat ───────────────────────────────────────────────────────────────
export type HeartbeatResult =
  | "counted" // staff, presence counted
  | "sent" // sent, but response not a counted confirmation
  | "not-staff" // server says this user is not staff
  | "skipped" // conditions not met (hidden tab, offline, idle, other tab sent)
  | "failed"; // network error or non-200

export async function sendHeartbeat(userId: string): Promise<HeartbeatResult> {
  if (!isPresenceConfigured()) return "skipped";
  if (isMarkedNotStaff(userId)) return "not-staff";
  if (typeof document !== "undefined" && document.visibilityState !== "visible") return "skipped";
  if (typeof navigator !== "undefined" && !navigator.onLine) return "skipped";

  const now = Date.now();
  if (now - getLastActivity() > ACTIVE_WINDOW_MINUTES * 60_000) return "skipped";

  // Cross-tab throttle: another tab sent recently.
  try {
    const last = Number(localStorage.getItem(LAST_HEARTBEAT_KEY) ?? 0);
    if (Number.isFinite(last) && now - last < HEARTBEAT_SKIP_SECONDS * 1000) return "skipped";
  } catch {
    /* ignore */
  }

  const { data } = await authClient.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return "skipped";

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);
  try {
    const res = await fetch(`${PORTAL_FUNCTIONS_URL}/ingest-presence`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ source: SITE_CODE }),
      signal: controller.signal,
    });
    if (!res.ok) return "failed";

    const json = (await res.json().catch(() => null)) as
      | { ok?: boolean; counted?: boolean }
      | null;

    try {
      localStorage.setItem(LAST_HEARTBEAT_KEY, String(now));
    } catch {
      /* ignore */
    }

    if (json && json.ok === true && json.counted === false) {
      markNotStaff(userId);
      return "not-staff";
    }
    if (json && json.ok === true && json.counted === true) return "counted";
    return "sent";
  } catch {
    return "failed";
  } finally {
    clearTimeout(timeout);
  }
}
