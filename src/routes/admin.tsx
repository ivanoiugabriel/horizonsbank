import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState, useCallback } from "react";
import { ShieldCheck, RefreshCw, Search, Check, X, Mail, GraduationCap, History, Users, Gamepad2, Clock, ShoppingBag } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/hooks/useAuth";
import { supabase, type Profile, type Faculty } from "@/lib/supabase";
import { RouletteManager } from "@/components/admin/RouletteManager";
import { QuizManager } from "@/components/admin/QuizManager";
import { ExistingTests } from "@/components/admin/ExistingTests";
import { ShopManager } from "@/components/admin/ShopManager";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
} from "@/components/ui/drawer";

const STAFF_ROLES = ["rector", "decan", "prodecan", "secretar"] as const;
const ADMIN_ROLES = new Set<string>(STAFF_ROLES);
const ROLE_OPTIONS = [
  "decan",
  "prodecan",
  "rector",
  "secretar",
  "student_doctorand",
  "student_initiat",
  "student_licentiat",
  "student_masterand",
] as const;
type AdminTab = "users" | "games" | "shop";


export const Route = createFileRoute("/admin")({
  component: AdminDashboard,
  head: () => ({
    meta: [
      { title: "Staff Dashboard — Horizons Profile" },
      { name: "description", content: "Aprobă cereri în ecosistemul Horizons." },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

type Row = Profile & { faculty?: Faculty | null };

function AdminDashboard() {
  const { profile, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<{ code: string; message: string } | null>(null);
  const [tab, setTab] = useState<AdminTab>("users");


  useEffect(() => {
    if (authLoading) return;
    const role = profile?.role?.toLowerCase();
    if (!role || !ADMIN_ROLES.has(role)) navigate({ to: "/" });
  }, [profile, authLoading, navigate]);

  const currentRole = profile?.role?.toLowerCase() ?? "";
  const isRector = currentRole === "rector";

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    // RLS handles per-role visibility (rector -> all, decan/prodecan/secretar -> own faculty).
    const { data, error: fetchErr } = await supabase
      .from("profiles")
      .select("*, faculty:faculties(id, code, name, sector)")
      .order("created_at", { ascending: false });

    if (fetchErr) {
      console.error("Admin Fetch Error:", fetchErr);
      setError({ code: fetchErr.code ?? "DB_PROFILES", message: fetchErr.message });
      setLoading(false);
      return;
    }
    setRows((data as Row[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    const role = profile?.role?.toLowerCase();
    if (role && ADMIN_ROLES.has(role)) fetchData();
  }, [profile, fetchData]);

  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [historyUser, setHistoryUser] = useState<Row | null>(null);

  const invokeManage = async (
    targetUserId: string,
    action: "approve" | "reject" | "update_role",
    newRole?: string,
  ) => {
    setUpdatingId(targetUserId);
    setError(null);
    try {
      const { data, error: fnErr } = await supabase.functions.invoke("manage-user", {
        body: { action, targetUserId, newRole },
      });
      if (fnErr) throw fnErr;
      if (data && typeof data === "object" && "error" in data && data.error) {
        throw new Error(String((data as { error: unknown }).error));
      }
      toast.success(
        action === "approve"
          ? "Utilizator aprobat."
          : action === "reject"
            ? "Cerere respinsă."
            : `Rol actualizat: ${newRole}`,
      );
      await fetchData();
    } catch (e) {
      const message = e instanceof Error ? e.message : "Acțiune eșuată.";
      console.error("manage-user error:", e);
      toast.error(message, { style: { background: "#3f1414", color: "#fecaca" } });
      setError({ code: "EDGE_FN", message });
    } finally {
      setUpdatingId(null);
    }
  };


  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => {
      const fac = r.faculty ? `${r.faculty.code} ${r.faculty.name}` : "";
      return (
        (r.full_name ?? "").toLowerCase().includes(q) ||
        (r.email ?? "").toLowerCase().includes(q) ||
        fac.toLowerCase().includes(q) ||
        (r.username ?? "").toLowerCase().includes(q)
      );
    });
  }, [rows, query]);

  const pending = filtered.filter((r) => r.approval_status === "pending");
  const approved = filtered.filter((r) => r.approval_status === "approved");

  if (authLoading || !profile) {
    return (
      <div className="min-h-screen bg-midnight-deep flex items-center justify-center text-white/60 font-serif tracking-[0.3em] text-xs uppercase">
        Verifying credentials…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-midnight-deep text-white">
      <div className="mx-auto max-w-7xl px-6 py-16 md:py-24">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-sm border border-gold/40 bg-midnight text-gold">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="font-serif text-4xl md:text-5xl text-white">Staff Dashboard</h1>
              <span className="inline-flex items-center rounded-full bg-gold/15 border border-gold/40 px-3 py-1 font-serif text-[10px] uppercase tracking-[0.3em] text-gold">
                Administrator
              </span>
            </div>
            <p className="mt-2 text-white/60 text-sm">Aprobă cereri din toate facultățile.</p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="mt-8 flex border-b border-white/10">
          <TabButton active={tab === "users"} onClick={() => setTab("users")} icon={<Users className="h-4 w-4" />}>
            User Management
          </TabButton>
          <TabButton active={tab === "games"} onClick={() => setTab("games")} icon={<Gamepad2 className="h-4 w-4" />}>
            Game Manager
          </TabButton>
          {isRector && (
            <TabButton active={tab === "settings"} onClick={() => setTab("settings")} icon={<Settings className="h-4 w-4" />}>
              System Settings
            </TabButton>
          )}
        </div>

        {tab === "users" && (
          <>
            <div className="mt-8 flex flex-col gap-3 md:flex-row md:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-white/40" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Caută email, nume sau facultate…"
                  className="w-full rounded-md border border-white/10 bg-midnight/60 pl-11 pr-4 py-3 text-sm text-white placeholder:text-white/40 focus:border-gold focus:outline-none"
                />
              </div>
              <button
                onClick={fetchData}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-md border border-white/10 bg-midnight/60 px-5 py-3 font-serif text-xs uppercase tracking-[0.25em] text-white/85 transition-colors hover:border-gold/50 hover:text-gold disabled:opacity-60"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                Reîmprospătează
              </button>
            </div>

            {error && (
              <div className="mt-6 rounded-md border border-[#e57373]/40 bg-[#e57373]/10 px-4 py-3 text-sm text-[#e57373]">
                <strong>{error.code}:</strong> {error.message}
              </div>
            )}

            <SectionCard title="Cereri în așteptare" count={pending.length} className="mt-10">
              {pending.length === 0 ? (
                <EmptyState label="Nicio cerere în așteptare." />
              ) : (
                <ul className="divide-y divide-white/5">
                  {pending.map((r) => (
                    <RowItem
                      key={r.id}
                      row={r}
                      actions={
                        <>
                          <button
                            disabled={updatingId === r.id}
                            onClick={() => invokeManage(r.id, "approve")}
                            className="inline-flex items-center gap-1.5 rounded-sm border border-emerald-400/40 bg-emerald-400/10 px-3 py-1.5 font-serif text-[11px] uppercase tracking-[0.2em] text-emerald-300 hover:bg-emerald-400/20 disabled:opacity-50"
                          >
                            <Check className="h-3.5 w-3.5" /> Aprobă
                          </button>
                          <button
                            disabled={updatingId === r.id}
                            onClick={() => invokeManage(r.id, "reject")}
                            className="inline-flex items-center gap-1.5 rounded-sm border border-[#e57373]/40 bg-[#e57373]/10 px-3 py-1.5 font-serif text-[11px] uppercase tracking-[0.2em] text-[#e57373] hover:bg-[#e57373]/20 disabled:opacity-50"
                          >
                            <X className="h-3.5 w-3.5" /> Respinge
                          </button>
                        </>
                      }
                    />
                  ))}
                </ul>
              )}
            </SectionCard>

            <SectionCard title="Utilizatori aprobați" count={approved.length} className="mt-8">
              {approved.length === 0 ? (
                <EmptyState label="Niciun utilizator aprobat." />
              ) : (
                <ul className="divide-y divide-white/5">
                  {approved.map((r) => (
                    <RowItem
                      key={r.id}
                      row={r}
                      actions={
                        <>
                          <select
                            disabled={updatingId === r.id}
                            value={(r.role ?? "").toLowerCase()}
                            onChange={(e) => invokeManage(r.id, "update_role", e.target.value)}
                            className="rounded-sm border border-gold/40 bg-midnight px-2 py-1.5 font-serif text-[11px] uppercase tracking-[0.2em] text-gold focus:border-gold focus:outline-none disabled:opacity-50"
                          >
                            {!ROLE_OPTIONS.includes((r.role ?? "").toLowerCase() as (typeof ROLE_OPTIONS)[number]) && (
                              <option value={(r.role ?? "").toLowerCase()} className="bg-midnight-deep text-white">
                                {(r.role ?? "—")}
                              </option>
                            )}
                            {ROLE_OPTIONS.map((role) => (
                              <option key={role} value={role} className="bg-midnight-deep text-white">
                                {role}
                              </option>
                            ))}
                          </select>
                          <button
                            onClick={() => setHistoryUser(r)}
                            className="inline-flex items-center gap-1.5 rounded-sm border border-white/15 bg-white/5 px-3 py-1.5 font-serif text-[11px] uppercase tracking-[0.2em] text-white/80 hover:border-gold/50 hover:text-gold"
                          >
                            <History className="h-3.5 w-3.5" /> History
                          </button>
                        </>
                      }
                    />
                  ))}
                </ul>
              )}
            </SectionCard>
          </>
        )}

        {tab === "games" && (
          <div className="mt-8 flex flex-col gap-8">
            <RouletteManager />
            <QuizManager />
            <ExistingTests />
          </div>
        )}

        {tab === "settings" && isRector && <SystemSettings />}
      </div>

      <UserHistoryDrawer user={historyUser} onClose={() => setHistoryUser(null)} />
    </div>
  );
}


function SectionCard({
  title,
  count,
  children,
  className = "",
}: {
  title: string;
  count: number;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-lg border border-white/10 bg-midnight/60 backdrop-blur-sm ${className}`}>
      <header className="flex items-center gap-3 border-b border-white/5 px-6 py-4">
        <h2 className="font-serif text-lg text-white">{title}</h2>
        <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-white/10 px-2 py-0.5 font-sans text-xs font-semibold text-white/85">
          {count}
        </span>
      </header>
      <div className="px-2 py-2 md:px-4 md:py-3">{children}</div>
    </section>
  );
}

function EmptyState({ label }: { label: string }) {
  return <div className="flex items-center justify-center px-6 py-14 text-sm text-white/45">{label}</div>;
}

function TabButton({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-2 px-5 py-3 font-serif text-xs uppercase tracking-[0.25em] border-b-2 transition-colors ${
        active
          ? "border-gold text-gold bg-gold/5"
          : "border-transparent text-white/55 hover:text-white"
      }`}
    >
      {icon}
      {children}
    </button>
  );
}


function RowItem({ row, actions }: { row: Row; actions?: React.ReactNode }) {
  const name = row.full_name ?? row.username ?? "Unnamed";
  const inits = (name || row.email || "?")
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <li className="flex flex-col gap-3 px-4 py-4 md:flex-row md:items-center md:gap-4">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gold/40 bg-midnight text-xs font-semibold uppercase text-gold">
        {inits}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-serif text-base text-white">{name}</p>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/55">
          <span className="inline-flex items-center gap-1">
            <Mail className="h-3 w-3" /> {row.email}
          </span>
          {row.faculty && (
            <span className="inline-flex items-center gap-1">
              <GraduationCap className="h-3 w-3" /> {row.faculty.code} — {row.faculty.name}
            </span>
          )}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2 md:justify-end">{actions}</div>}
    </li>
  );
}

type ActivityLog = {
  id: string;
  action?: string | null;
  description?: string | null;
  created_at: string;
};

function UserHistoryDrawer({ user, onClose }: { user: Row | null; onClose: () => void }) {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoading(true);
    setErr(null);
    supabase
      .from("user_activity_logs")
      .select("id, action, description, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setErr(error.message);
        else setLogs((data as ActivityLog[]) ?? []);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const name = user?.full_name ?? user?.username ?? user?.email ?? "User";

  return (
    <Drawer open={!!user} onOpenChange={(open) => !open && onClose()}>
      <DrawerContent className="border-t border-gold/30 bg-midnight-deep text-white">
        <DrawerHeader className="border-b border-white/5">
          <DrawerTitle className="font-serif text-2xl text-white">
            {name}
            <span className="text-gold">'s Activity Log</span>
          </DrawerTitle>
          <DrawerDescription className="font-serif text-[10px] uppercase tracking-[0.3em] text-white/50">
            Audit trail · user_activity_logs
          </DrawerDescription>
        </DrawerHeader>

        <div className="max-h-[65vh] overflow-y-auto px-6 py-6">
          {loading && (
            <p className="text-center text-sm text-white/50">Se încarcă…</p>
          )}
          {err && (
            <div className="rounded-md border border-[#e57373]/40 bg-[#e57373]/10 px-4 py-3 text-sm text-[#e57373]">
              {err}
            </div>
          )}
          {!loading && !err && logs.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full border border-gold/30 bg-midnight text-gold">
                <History className="h-6 w-6" />
              </div>
              <p className="mt-4 font-serif text-lg text-white">Nicio activitate încă</p>
              <p className="mt-1 text-sm text-white/50">
                Acest utilizator nu are acțiuni înregistrate în jurnalul de audit.
              </p>
            </div>
          )}
          {!loading && logs.length > 0 && (
            <ol className="relative border-l border-gold/25 pl-6">
              {logs.map((log) => (
                <li key={log.id} className="mb-6 last:mb-0">
                  <span className="absolute -left-[7px] flex h-3.5 w-3.5 items-center justify-center rounded-full border border-gold/60 bg-midnight-deep">
                    <span className="h-1.5 w-1.5 rounded-full bg-gold" />
                  </span>
                  <div className="flex items-center gap-2 font-serif text-[10px] uppercase tracking-[0.3em] text-gold/80">
                    <Clock className="h-3 w-3" />
                    {new Date(log.created_at).toLocaleString("ro-RO", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                  <p className="mt-1.5 text-sm text-white/90">
                    {log.description ?? log.action ?? "Acțiune necunoscută"}
                  </p>
                  {log.action && log.description && (
                    <p className="mt-0.5 text-[11px] uppercase tracking-wider text-white/40">
                      {log.action}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}

type PlatformSetting = { platform_name: string; is_maintenance: boolean };

function SystemSettings() {
  const [settings, setSettings] = useState<PlatformSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setErr(null);
    const { data, error } = await supabase
      .from("platform_settings")
      .select("platform_name, is_maintenance")
      .order("platform_name");
    if (error) setErr(error.message);
    else setSettings((data as PlatformSetting[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggle = async (row: PlatformSetting) => {
    const next = !row.is_maintenance;
    setSavingId(row.platform_name);
    setSettings((prev) =>
      prev.map((s) => (s.platform_name === row.platform_name ? { ...s, is_maintenance: next } : s)),
    );
    const { error } = await supabase
      .from("platform_settings")
      .update({ is_maintenance: next })
      .eq("platform_name", row.platform_name);
    if (error) {
      toast.error(error.message, { style: { background: "#3f1414", color: "#fecaca" } });
      setSettings((prev) =>
        prev.map((s) =>
          s.platform_name === row.platform_name ? { ...s, is_maintenance: row.is_maintenance } : s,
        ),
      );
    } else {
      toast.success(`${row.platform_name}: ${next ? "mentenanță activată" : "live"}`);
    }
    setSavingId(null);
  };

  return (
    <div className="mt-8 rounded-lg border border-gold/30 bg-midnight/60 p-8">
      <div className="flex items-center gap-3 flex-wrap">
        <Settings className="h-5 w-5 text-gold" />
        <h2 className="font-serif text-2xl text-white">System Settings</h2>
        <span className="ml-2 inline-flex items-center rounded-full border border-gold/40 bg-gold/10 px-3 py-1 font-serif text-[10px] uppercase tracking-[0.3em] text-gold">
          Rector Only
        </span>
      </div>
      <p className="mt-3 text-sm text-white/60">
        Comută platformele între modul live și mentenanță.
      </p>

      {loading && <p className="mt-6 text-sm text-white/50">Se încarcă…</p>}
      {err && (
        <div className="mt-6 rounded-md border border-[#e57373]/40 bg-[#e57373]/10 px-4 py-3 text-sm text-[#e57373]">
          {err}
        </div>
      )}

      {!loading && !err && (
        <ul className="mt-6 divide-y divide-white/5 rounded-md border border-white/10 bg-midnight-deep">
          {settings.length === 0 && (
            <li className="px-4 py-6 text-center text-sm text-white/45">Nicio platformă configurată.</li>
          )}
          {settings.map((s) => {
            const isMaintenance = s.is_maintenance;
            const saving = savingId === s.platform_name;
            return (
              <li key={s.platform_name} className="flex items-center justify-between gap-4 px-5 py-4">
                <div>
                  <p className="font-serif text-base text-white capitalize">
                    {s.platform_name.replace(/_/g, " ")}
                  </p>
                  <p
                    className={`mt-0.5 font-serif text-[10px] uppercase tracking-[0.3em] ${
                      isMaintenance ? "text-[#e57373]" : "text-emerald-300"
                    }`}
                  >
                    {isMaintenance ? "Mentenanță" : "Live"}
                  </p>
                </div>
                <button
                  onClick={() => toggle(s)}
                  disabled={saving}
                  aria-pressed={isMaintenance}
                  className={`relative inline-flex h-7 w-14 items-center rounded-full border transition-colors disabled:opacity-50 ${
                    isMaintenance
                      ? "bg-[#e57373]/30 border-[#e57373]/50"
                      : "bg-emerald-400/20 border-emerald-400/50"
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-gold shadow transition-transform ${
                      isMaintenance ? "translate-x-8" : "translate-x-1"
                    }`}
                  />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}


