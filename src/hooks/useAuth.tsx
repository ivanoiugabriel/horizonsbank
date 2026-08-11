import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase, type Profile } from "@/lib/supabase";

let ssoSessionPromise: Promise<unknown> | null = null;
let hasSsoTokens = false;

if (typeof window !== "undefined") {
  const hash = window.location.hash;
  const params = hash.startsWith("#") ? new URLSearchParams(hash.slice(1)) : null;
  const accessToken = params?.get("access_token");
  const refreshToken = params?.get("refresh_token");

  if (accessToken && refreshToken) {
    hasSsoTokens = true;
    // Clear the hash immediately so the URL looks clean while setSession resolves.
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    ssoSessionPromise = supabase.auth
      .setSession({ access_token: accessToken, refresh_token: refreshToken })
      .then(({ error }) => {
        if (error) console.error("Failed to establish SSO session:", error);
      });
  }
}

type AuthCtx = {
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
    // Schema was split into three tables — merge them into the legacy Profile shape:
    //   profiles       -> identity   (id, email, username, full_name, created_at)
    //   user_roles     -> permissions (role, approval_status, faculty_id, sector)
    //   arena_wallets  -> economy    (credits)
    const [profileRes, walletRes, roleRes] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, email, username, full_name, horizon_id, created_at")
        .eq("id", uid)
        .maybeSingle(),
      supabase
        .from("arena_wallets")
        .select("credits, email, username")
        .eq("user_id", uid)
        .maybeSingle(),
      supabase
        .from("user_roles")
        .select("role, approval_status, faculty_id, sector, email, username, faculty:faculties(id, code, name, sector)")
        .eq("user_id", uid)
        .maybeSingle(),
    ]);

    if (profileRes.error) console.error("loadProfile: profiles error", profileRes.error);
    if (walletRes.error) console.error("loadProfile: arena_wallets error", walletRes.error);
    if (roleRes.error) console.error("loadProfile: user_roles error", roleRes.error);

    const p = profileRes.data as Record<string, unknown> | null;
    const w = walletRes.data as Record<string, unknown> | null;
    const r = roleRes.data as Record<string, unknown> | null;

    if (!p && !w && !r) {
      setProfile(null);
      return;
    }

    const merged: Profile = {
      id: uid,
      email: (p?.email ?? w?.email ?? r?.email ?? "") as string,
      full_name: (p?.full_name as string | null) ?? null,
      username: (p?.username ?? w?.username ?? r?.username ?? null) as string | null,
      horizon_id: (p?.horizon_id as number | null) ?? null,
      avatar_url: (p?.avatar_url as string | null) ?? null,
      created_at: (p?.created_at as string) ?? new Date().toISOString(),
      credits: (w?.credits as number | undefined) ?? 0,
      role: ((r?.role as Profile["role"] | undefined) ?? "student") as Profile["role"],
      approval_status: ((r?.approval_status as Profile["approval_status"] | undefined) ?? "pending"),
      faculty_id: (r?.faculty_id as string | null) ?? null,
      sector: (r?.sector as string | null) ?? null,
      active_title: null,
      faculty: (r?.faculty as Profile["faculty"]) ?? null,
    };
    setProfile(merged);
  };

  useEffect(() => {
    let active = true;

    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      if (s?.user) setTimeout(() => loadProfile(s.user.id), 0);
      else setProfile(null);
    });

    const initializeSession = async () => {
      await ssoSessionPromise;
      const { data } = await supabase.auth.getSession();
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
    session,
    profile,
    loading,
    isOptimisticallyLoggingIn,
    refreshProfile: async () => {
      if (session?.user) await loadProfile(session.user.id);
    },
    signIn: async (email, password) => {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      return { error: error?.message ?? null };
    },
    signUp: async (email, password, fullName) => {
      const { error } = await supabase.auth.signUp({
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
      await supabase.auth.signOut();
    },
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used inside AuthProvider");
  return v;
}
