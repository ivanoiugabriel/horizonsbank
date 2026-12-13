import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase, authClient, type Profile } from "@/lib/supabase";
import { SESSION_KEY, clearLocalSession, markSessionStartIfMissing, redirectToPortal } from "@/lib/ssoSession";

let ssoSessionPromise: Promise<void> | null = null;
let hasSsoTokens = false;
let recoveringAuthFailure = false;

async function recoverFromAuthFailure(): Promise<void> {
  if (recoveringAuthFailure) return;
  recoveringAuthFailure = true;
  await authClient.auth.signOut({ scope: "local" }).catch(() => undefined);
  clearLocalSession();
  redirectToPortal(true, true);
}

if (typeof window !== "undefined") {
  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const queryParams = new URLSearchParams(window.location.search);
  const accessToken = hashParams.get("access_token") ?? queryParams.get("access_token");
  const refreshToken = hashParams.get("refresh_token") ?? queryParams.get("refresh_token");
  const code = queryParams.get("code") ?? hashParams.get("code");

  if (accessToken || refreshToken || code) {
    hasSsoTokens = true;
    // Remove credentials before asynchronous processing or React re-renders.
    window.history.replaceState({}, document.title, window.location.pathname);
  }

  if (accessToken && refreshToken) {
    ssoSessionPromise = (async () => {
      try {
        const { data, error } = await authClient.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (error || !data.session) {
          await recoverFromAuthFailure();
          return;
        }
        try { localStorage.setItem(SESSION_KEY, Date.now().toString()); } catch { /* ignore */ }
      } catch {
        await recoverFromAuthFailure();
      }
    })();
  } else if (code) {
    ssoSessionPromise = (async () => {
      try {
        const { data, error } = await authClient.auth.exchangeCodeForSession(code);
        if (error || !data.session) {
          await recoverFromAuthFailure();
          return;
        }
        try { localStorage.setItem(SESSION_KEY, Date.now().toString()); } catch { /* ignore */ }
      } catch {
        await recoverFromAuthFailure();
      }
    })();
  } else if (accessToken || refreshToken) {
    ssoSessionPromise = recoverFromAuthFailure();
  }
}

/** roles_catalog lookup by exact role_id, then lowercase; never throws. */
export async function lookupRoleCatalog(role: string | undefined): Promise<{ level: number; displayName: string | null }> {
  if (!role) return { level: 0, displayName: null };
  for (const id of Array.from(new Set([role, role.toLowerCase()]))) {
    const { data, error } = await supabase
      .from("roles_catalog")
      .select("role_id, hierarchy_level, display_name")
      .eq("role_id", id)
      .maybeSingle();
    if (error) console.error("roles_catalog lookup error", error);
    if (data) return { level: Number(data.hierarchy_level) || 0, displayName: (data.display_name as string | null) ?? null };
  }
  console.warn("roles_catalog: no entry for role", role);
  return { level: 0, displayName: null };
}

/** Agency lookup tolerant of `agency` / `agencies` table naming; never throws. */
export async function lookupAgency(id: string | undefined): Promise<Record<string, unknown> | null> {
  if (!id) return null;
  for (const table of ["agency", "agencies"]) {
    const { data, error } = await supabase.from(table).select("*").eq("id", id).maybeSingle();
    if (error) { console.error(`${table} lookup error`, error); continue; }
    if (data) return data as Record<string, unknown>;
  }
  return null;
}

type AuthCtx = {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  isOptimisticallyLoggingIn: boolean;
  refreshProfile: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOptimisticallyLoggingIn, setIsOptimisticallyLoggingIn] = useState(hasSsoTokens);
  const intentionalLocalSignOut = useRef(false);
  const hadSession = useRef(false);

  const loadProfile = async (uid: string) => {
    // Sequential fetches — no relational joins (FK-restricted, they fail silently).
    const { data: profileRow, error: profileErr } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", uid)
      .maybeSingle();
    if (profileErr) console.error("loadProfile: profiles error", profileErr);

    // user_roles holds role + agency_id. Prefer the approved row; fall back to any row
    // so pending applicants still reach the agency-selection flow.
    let { data: roleData, error: roleErr } = await supabase
      .from("user_roles")
      .select("user_id, role, approval_status, agency_id")
      .eq("user_id", uid)
      .eq("approval_status", "approved")
      .limit(1)
      .maybeSingle();
    if (roleErr) console.error("loadProfile: user_roles (approved) error", roleErr);
    if (!roleData) {
      const res = await supabase
        .from("user_roles")
        .select("user_id, role, approval_status, agency_id")
        .eq("user_id", uid)
        .limit(1)
        .maybeSingle();
      if (res.error) console.error("loadProfile: user_roles error", res.error);
      roleData = res.data;
    }

    const catalog = await lookupRoleCatalog(roleData?.role as string | undefined);
    const agencyRow = await lookupAgency(roleData?.agency_id as string | undefined);

    const { data: wallet, error: walletErr } = await supabase
      .from("arena_wallets")
      .select("credits")
      .eq("user_id", uid)
      .maybeSingle();
    if (walletErr) console.error("loadProfile: arena_wallets error", walletErr);

    if (!profileRow && !roleData && !wallet) {
      setProfile(null);
      return;
    }

    const p = (profileRow ?? {}) as Record<string, unknown>;
    const r = (roleData ?? {}) as Record<string, unknown>;

    const merged: Profile = {
      ...(p as object),
      id: uid,
      email: (p.email as string) ?? "",
      full_name: (p.full_name as string | null) ?? null,
      username: (p.username as string | null) ?? null,
      horizon_id: (p.horizon_id as number | null) ?? null,
      avatar_url: (p.avatar_url as string | null) ?? null,
      created_at: (p.created_at as string) ?? new Date().toISOString(),
      role: ((r.role as Profile["role"]) ?? "student") as Profile["role"],
      hierarchy_level: catalog.level,
      role_display_name: catalog.displayName,
      approval_status: (r.approval_status as Profile["approval_status"]) ?? "pending",
      is_banned: Boolean(r.is_banned),
      banned_until: (r.banned_until as string | null) ?? null,
      agency_id: (r.agency_id as string | null) ?? null,
      agency_name: (agencyRow?.name as string) ?? "Unassigned",
      agency_code: (agencyRow?.code as string) ?? "—",
      agency_sector: (agencyRow?.sector as string) ?? "—",
      sector: (agencyRow?.sector as string | null) ?? null,
      credits: (wallet?.credits as number | undefined) ?? 0,
      active_title: null,
      agency: agencyRow
        ? {
            id: agencyRow.id as string,
            code: agencyRow.code as string,
            name: agencyRow.name as string,
            sector: (agencyRow.sector as string | null) ?? null,
          }
        : null,
    };
    setProfile(merged);
  };

  useEffect(() => {
    let active = true;

    const { data: sub } = authClient.auth.onAuthStateChange((event, nextSession) => {
      if (recoveringAuthFailure) return;
      if (event === "TOKEN_REFRESHED" && !nextSession) {
        void recoverFromAuthFailure();
        return;
      }
      if (event === "SIGNED_OUT" && hadSession.current && !intentionalLocalSignOut.current) {
        void recoverFromAuthFailure();
        return;
      }

      hadSession.current = Boolean(nextSession);
      setSession(nextSession);
      if (nextSession) markSessionStartIfMissing();
      if (nextSession?.user) setTimeout(() => loadProfile(nextSession.user.id), 0);
      else setProfile(null);
    });

    const initializeSession = async () => {
      let initialSession: Session | null;
      try {
        await ssoSessionPromise;
        const { data, error } = await authClient.auth.getSession();
        if (error) throw error;
        initialSession = data.session;
      } catch {
        await recoverFromAuthFailure();
        if (active) {
          setLoading(false);
          setIsOptimisticallyLoggingIn(false);
        }
        return;
      }

      if (!active) return;
      hadSession.current = Boolean(initialSession);
      setSession(initialSession);
      if (initialSession?.user) await loadProfile(initialSession.user.id);
      if (active) {
        setLoading(false);
        setIsOptimisticallyLoggingIn(false);
      }
    };

    void initializeSession();

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const signOut = useCallback(async () => {
    intentionalLocalSignOut.current = true;
    await authClient.auth.signOut({ scope: "local" }).catch(() => undefined);
    clearLocalSession();
    hadSession.current = false;
    setSession(null);
    setProfile(null);
    redirectToPortal(true);
  }, []);

  const value: AuthCtx = {
    user: session?.user ?? null,
    session,
    profile,
    loading,
    isOptimisticallyLoggingIn,
    refreshProfile: async () => {
      if (session?.user) await loadProfile(session.user.id);
    },
    signIn: async (email, password) => {
      const { error } = await authClient.auth.signInWithPassword({ email, password });
      return { error: error?.message ?? null };
    },
    signUp: async (email, password, fullName) => {
      const { error } = await authClient.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: typeof window !== "undefined" ? window.location.origin : undefined,
        },
      });
      return { error: error?.message ?? null };
    },
    signOut,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used inside AuthProvider");
  return v;
}
