import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase, authClient, type Profile } from "@/lib/supabase";
import { SESSION_KEY, clearLocalSession, markSessionStartIfMissing, redirectToPortal } from "@/lib/ssoSession";

let ssoSessionPromise: Promise<unknown> | null = null;
let hasSsoTokens = false;

if (typeof window !== "undefined") {
  const hash = window.location.hash;
  const params = hash.startsWith("#") ? new URLSearchParams(hash.slice(1)) : null;
  const accessToken = params?.get("access_token");
  const refreshToken = params?.get("refresh_token");

  const query = new URLSearchParams(window.location.search);
  const code = query.get("code");

  if (accessToken && refreshToken) {
    hasSsoTokens = true;
    try { localStorage.setItem(SESSION_KEY, Date.now().toString()); } catch { /* ignore */ }
    // Clear the hash immediately so the URL looks clean while setSession resolves.
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    ssoSessionPromise = authClient.auth
      .setSession({ access_token: accessToken, refresh_token: refreshToken })
      .then(({ error }) => {
        if (error) console.error("Failed to establish SSO session:", error);
      });
  } else if (code) {
    hasSsoTokens = true;
    query.delete("code");
    const qs = query.toString();
    window.history.replaceState(null, "", window.location.pathname + (qs ? `?${qs}` : ""));
    ssoSessionPromise = authClient.auth.exchangeCodeForSession(code).then(({ error }) => {
      if (error) console.error("Failed to exchange SSO code:", error);
      else { try { localStorage.setItem(SESSION_KEY, Date.now().toString()); } catch { /* ignore */ } }
    });
  }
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

  const loadProfile = async (uid: string) => {
    // Sequential fetches — no relational joins (FK-restricted, they fail silently).
    const { data: profileRow, error: profileErr } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", uid)
      .maybeSingle();
    if (profileErr) console.error("loadProfile: profiles error", profileErr);

    const { data: roleData, error: roleErr } = await supabase
      .from("user_roles")
      .select("user_id, role, approval_status, agency_id")
      .eq("user_id", uid)
      .maybeSingle();
    if (roleErr) console.error("loadProfile: user_roles error", roleErr);

    let agencyRow: Record<string, unknown> | null = null;
    if (roleData?.agency_id) {
      const { data, error } = await supabase
        .from("agency")
        .select("*")
        .eq("id", roleData.agency_id)
        .maybeSingle();
      if (error) console.error("loadProfile: agency error", error);
      agencyRow = data as Record<string, unknown> | null;
    }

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

    const { data: sub } = authClient.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      if (s) markSessionStartIfMissing();
      if (s?.user) setTimeout(() => loadProfile(s.user.id), 0);
      else setProfile(null);
    });

    const initializeSession = async () => {
      await ssoSessionPromise;
      const { data } = await authClient.auth.getSession();
      if (!active) return;
      setSession(data.session);
      if (data.session?.user) await loadProfile(data.session.user.id);
      if (active) {
        setLoading(false);
        setIsOptimisticallyLoggingIn(false);
      }
    };

    initializeSession();

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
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
    signOut: async () => {
      await authClient.auth.signOut({ scope: "local" }).catch(() => undefined);
      clearLocalSession();
      setSession(null);
      setProfile(null);
      redirectToPortal(false);
    },
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used inside AuthProvider");
  return v;
}
