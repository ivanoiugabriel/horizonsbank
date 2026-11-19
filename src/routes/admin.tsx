import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { ShieldAlert, Coins, BookOpen, Ticket, Check, X, RefreshCw, FileWarning } from "lucide-react";
import { toast } from "@/lib/toast";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/lib/supabase";
import { ArcadeManager } from "@/components/admin/ArcadeManager";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { EmptyState } from "@/components/EmptyState";
import { TICKET_STATUS_CLASS, TICKET_STATUS_LABEL, type TicketRow, type TicketStatus } from "@/lib/tickets";
import {
  FALLBACK_LEVELS, MIN_STAFF_LEVEL, canAddDosar, canTransferHc, inScope, isGlobal, visibleTabs, type StaffTab,
} from "@/lib/staff-rules";

export const Route = createFileRoute("/admin")({
  component: AdminDashboard,
  head: () => ({
    meta: [
      { title: "Staff Dashboard — Horizons Arena" },
      { name: "description", content: "Panou de administrare pe roluri pentru staff-ul Horizons." },
      { property: "og:title", content: "Staff Dashboard — Horizons Arena" },
      { property: "og:description", content: "Panou de administrare pe roluri pentru staff-ul Horizons." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

const TAB_LABEL: Record<StaffTab, string> = {
  economie: "Economie & Utilizatori",
  cronici: "Moderare Cronici",
  arcade: "Arcade Manager",
  tichete: "Tichete & Dosar",
};

type Ctx = { level: number; agencyId: string | null; userId: string };
type RoleRow = { user_id: string; role: string | null; agency_id: string | null };

const card = "rounded-md border border-white/10 bg-white/5";
const goldBtn = "inline-flex items-center gap-2 rounded-sm bg-[#C6A357] px-3 py-1.5 font-serif text-[10px] uppercase tracking-[0.18em] text-[#0B1521] hover:opacity-90 disabled:opacity-50";
const ghostBtn = "inline-flex items-center gap-2 rounded-sm border border-white/15 px-3 py-1.5 font-serif text-[10px] uppercase tracking-[0.18em] text-white/70 hover:border-[#C6A357]/60 hover:text-[#C6A357] disabled:opacity-50";

async function agencyByUser(ids: string[]) {
  const map: Record<string, string | null> = {};
  if (!ids.length) return map;
  const { data } = await supabase.from("user_roles").select("user_id, agency_id").in("user_id", ids);
  ((data as RoleRow[] | null) ?? []).forEach((r) => { map[r.user_id] = r.agency_id; });
  return map;
}

async function namesByUser(ids: string[]) {
  const map: Record<string, string> = {};
  if (!ids.length) return map;
  const { data } = await supabase.from("profiles").select("user_id, username, full_name, email").in("user_id", ids);
  ((data as { user_id: string; username: string | null; full_name: string | null; email: string | null }[] | null) ?? [])
    .forEach((p) => { map[p.user_id] = p.username || p.full_name || p.email || p.user_id.slice(0, 8); });
  return map;
}

function AdminDashboard() {
  const { user, loading: authLoading } = useAuth();
  const [ctx, setCtx] = useState<Ctx | null>(null);
  const [checking, setChecking] = useState(true);
  const [tab, setTab] = useState<StaffTab>("economie");

  useEffect(() => {
    if (authLoading) return;
    if (!user) { setChecking(false); return; }
    (async () => {
      const { data: roleRow } = await supabase.from("user_roles").select("role, agency_id").eq("user_id", user.id).maybeSingle();
      const role = (roleRow?.role as string | undefined)?.toLowerCase() ?? "";
      let level = 0;
      if (role) {
        const { data: cat } = await supabase.from("roles_catalog").select("hierarchy_level").eq("role_id", role).maybeSingle();
        level = typeof cat?.hierarchy_level === "number" ? cat.hierarchy_level : FALLBACK_LEVELS[role] ?? 0;
      }
      setCtx({ level, agencyId: (roleRow?.agency_id as string | null) ?? null, userId: user.id });
      setChecking(false);
    })();
  }, [user, authLoading]);

  if (authLoading || checking) return <div className="min-h-[60vh] bg-[#0B1521] py-20"><LoadingSpinner /></div>;
  if (!ctx || ctx.level < MIN_STAFF_LEVEL) {
    return (
      <div className="min-h-[60vh] bg-[#0B1521] px-6 py-20">
        <div className="mx-auto max-w-lg">
          <EmptyState icon={ShieldAlert} title="Acces interzis" description="Această zonă este rezervată staff-ului universitar autorizat." />
        </div>
      </div>
    );
  }

  const tabs = visibleTabs(ctx.level);
  const active = tabs.includes(tab) ? tab : tabs[0];

  return (
    <div className="min-h-screen bg-[#0B1521] px-4 py-10 md:px-8">
      <div className="mx-auto max-w-6xl">
        <p className="text-[10px] uppercase tracking-[0.3em] text-[#C6A357]">
          {isGlobal(ctx.level) ? "Acces global" : "Acces local · facultatea ta"} · nivel {ctx.level}
        </p>
        <h1 className="mt-2 font-serif text-3xl text-white md:text-4xl">Staff Dashboard</h1>
        <nav className="mt-8 mb-6 flex w-full flex-row gap-6 overflow-x-auto border-b border-white/10">
          {tabs.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`whitespace-nowrap border-b-2 pb-3 font-serif text-xs uppercase tracking-[0.2em] transition-colors ${
                active === t ? "border-[#C6A357] text-[#C6A357]" : "border-transparent text-white/50 hover:text-white/80"
              }`}
            >
              {TAB_LABEL[t]}
            </button>
          ))}
        </nav>
        {active === "economie" && <EconomyTab ctx={ctx} />}
        {active === "cronici" && <CroniciTab ctx={ctx} />}
        {active === "arcade" && <ArcadeManager />}
        {active === "tichete" && <TicketsTab ctx={ctx} />}
      </div>
    </div>
  );
}

/* ---------------- TAB 1 ---------------- */
type UserRow = { user_id: string; name: string; email: string; horizon_id: number | null; role: string; credits: number };

function EconomyTab({ ctx }: { ctx: Ctx }) {
  const [rows, setRows] = useState<UserRow[] | null>(null);
  const [target, setTarget] = useState<UserRow | null>(null);

  const load = useCallback(async () => {
    setRows(null);
    let q = supabase.from("user_roles").select("user_id, role, agency_id");
    if (!isGlobal(ctx.level)) {
      if (!ctx.agencyId) { setRows([]); return; }
      q = q.eq("agency_id", ctx.agencyId);
    }
    const { data: roles, error } = await q;
    if (error) { toast.error(`Utilizatorii nu au putut fi încărcați: ${error.message}`); setRows([]); return; }
    const list = ((roles as RoleRow[] | null) ?? []).filter((r) => inScope(ctx.level, ctx.agencyId, r.agency_id));
    const ids = list.map((r) => r.user_id);
    if (!ids.length) { setRows([]); return; }
    const { data: profs } = await supabase.from("profiles").select("user_id, username, full_name, email, horizon_id").in("user_id", ids);
    const { data: wallets } = await supabase.from("arena_wallets").select("user_id, credits").in("user_id", ids);
    const pMap = new Map(((profs as { user_id: string; username: string | null; full_name: string | null; email: string | null; horizon_id: number | null }[] | null) ?? []).map((p) => [p.user_id, p]));
    const wMap = new Map(((wallets as { user_id: string; credits: number }[] | null) ?? []).map((w) => [w.user_id, w.credits]));
    setRows(list.map((r) => {
      const p = pMap.get(r.user_id);
      return {
        user_id: r.user_id,
        name: p?.username || p?.full_name || r.user_id.slice(0, 8),
        email: p?.email ?? "",
        horizon_id: p?.horizon_id ?? null,
        role: r.role ?? "student",
        credits: wMap.get(r.user_id) ?? 0,
      };
    }));
  }, [ctx]);

  useEffect(() => { void load(); }, [load]);

  if (!rows) return <LoadingSpinner />;
  if (!rows.length) return <EmptyState icon={Coins} title="Niciun utilizator" description="Nu există utilizatori în aria ta de acces." />;

  return (
    <div className={`${card} overflow-x-auto`}>
      <table className="w-full min-w-[720px] text-left">
        <thead>
          <tr className="border-b border-white/10 text-[10px] uppercase tracking-[0.2em] text-[#C6A357]">
            <th className="px-5 py-4">Utilizator</th><th className="px-5 py-4">Rol</th><th className="px-5 py-4">Horizon ID</th>
            <th className="px-5 py-4 text-right">HC</th>{canTransferHc(ctx.level) && <th className="px-5 py-4" />}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/10">
          {rows.map((r) => (
            <tr key={r.user_id} className="hover:bg-white/5">
              <td className="px-5 py-3"><p className="text-sm text-white">{r.name}</p><p className="text-xs text-white/40">{r.email}</p></td>
              <td className="px-5 py-3 text-xs uppercase tracking-wider text-white/60">{r.role}</td>
              <td className="px-5 py-3 text-xs text-white/60">{r.horizon_id ?? "—"}</td>
              <td className="px-5 py-3 text-right font-serif text-[#C6A357]">{r.credits}</td>
              {canTransferHc(ctx.level) && (
                <td className="px-5 py-3 text-right"><button className={goldBtn} onClick={() => setTarget(r)}><Coins className="h-3 w-3" /> Modifică HC</button></td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {target && canTransferHc(ctx.level) && <TransferModal user={target} onClose={() => setTarget(null)} onDone={() => { setTarget(null); void load(); }} />}
    </div>
  );
}

function TransferModal({ user, onClose, onDone }: { user: UserRow; onClose: () => void; onDone: () => void }) {
  const { user: caller } = useAuth();
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!caller) return;
    const n = Number(amount);
    if (!Number.isInteger(n) || n === 0) { toast.error("Introdu o sumă întreagă, diferită de 0 (negativ pentru retragere)."); return; }
    if (!description.trim()) { toast.error("Adaugă o descriere."); return; }
    setSaving(true);
    const { error } = await supabase.rpc("admin_transfer_hc", { p_user_id: caller.id, target_user: user.user_id, amount: n, description: description.trim() });
    setSaving(false);
    if (error) { toast.error(`Transfer eșuat: ${error.message}`); return; }
    toast.success(`${n > 0 ? "+" : ""}${n} HC pentru ${user.name}.`);
    onDone();
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-md border border-[#C6A357]/30 bg-[#0B1521] p-6">
        <h3 className="font-serif text-xl text-[#C6A357]">Modifică HC</h3>
        <p className="mt-1 text-sm text-white/50">{user.name} · sold curent {user.credits} HC</p>
        <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Sumă (ex. 100 sau -50)" className="mt-5 w-full rounded-sm border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white outline-none focus:border-[#C6A357]" />
        <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Descriere" className="mt-3 w-full rounded-sm border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white outline-none focus:border-[#C6A357]" />
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" className={ghostBtn} onClick={onClose}>Anulează</button>
          <button type="submit" className={goldBtn} disabled={saving}>Confirmă</button>
        </div>
      </form>
    </div>
  );
}

/* ---------------- TAB 2 ---------------- */
type PendingStory = { id: string; title: string | null; content: string | null; author_name: string | null; user_id: string | null; created_at: string };

function CroniciTab({ ctx }: { ctx: Ctx }) {
  const [rows, setRows] = useState<PendingStory[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setRows(null);
    const { data, error } = await supabase.from("cronici").select("id, title, content, author_name, user_id, created_at").eq("status", "pending").order("created_at", { ascending: true });
    if (error) { toast.error(`Cronicile nu au putut fi încărcate: ${error.message}`); setRows([]); return; }
    let list = (data as PendingStory[] | null) ?? [];
    if (!isGlobal(ctx.level)) {
      const agencies = await agencyByUser(Array.from(new Set(list.map((s) => s.user_id).filter((v): v is string => Boolean(v)))));
      list = list.filter((s) => s.user_id && inScope(ctx.level, ctx.agencyId, agencies[s.user_id]));
    }
    setRows(list);
  }, [ctx]);

  useEffect(() => { void load(); }, [load]);

  const moderate = async (id: string, status: "approved" | "rejected") => {
    if (!ctx.userId) return;
    setBusy(id);
    const { error } = await supabase.rpc("moderate_cronica", { p_user_id: ctx.userId, id, status });
    setBusy(null);
    if (error) { toast.error(`Moderare eșuată: ${error.message}`); return; }
    toast.success(status === "approved" ? "Cronică aprobată." : "Cronică respinsă.");
    setRows((cur) => cur?.filter((s) => s.id !== id) ?? null);
  };

  if (!rows) return <LoadingSpinner />;
  if (!rows.length) return <EmptyState icon={BookOpen} title="Nicio cronică în așteptare" description="Toate poveștile au fost moderate." />;
  return (
    <div className="grid gap-4">
      {rows.map((s) => (
        <article key={s.id} className={`${card} p-5`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-serif text-lg text-white">{s.title || "Fără titlu"}</h3>
              <p className="text-xs text-white/40">{s.author_name ?? "Autor necunoscut"} · {new Date(s.created_at).toLocaleString("ro-RO")}</p>
            </div>
            <div className="flex gap-2">
              <button className={goldBtn} disabled={busy === s.id} onClick={() => moderate(s.id, "approved")}><Check className="h-3 w-3" /> Aprobă</button>
              <button className={ghostBtn} disabled={busy === s.id} onClick={() => moderate(s.id, "rejected")}><X className="h-3 w-3" /> Respinge</button>
            </div>
          </div>
          {s.content && <p className="mt-3 line-clamp-4 whitespace-pre-wrap text-sm leading-6 text-white/70">{s.content}</p>}
        </article>
      ))}
    </div>
  );
}

/* ---------------- TAB 4 ---------------- */
function TicketsTab({ ctx }: { ctx: Ctx }) {
  const [rows, setRows] = useState<TicketRow[] | null>(null);
  const [names, setNames] = useState<Record<string, string>>({});
  const [dosarFor, setDosarFor] = useState<TicketRow | null>(null);

  const load = useCallback(async () => {
    setRows(null);
    const { data, error } = await supabase.from("tickets").select("*").order("created_at", { ascending: false });
    if (error) { toast.error(`Tichetele nu au putut fi încărcate: ${error.message}`); setRows([]); return; }
    let list = (data as TicketRow[] | null) ?? [];
    const ids = Array.from(new Set(list.flatMap((t) => [t.creator_id, t.reported_user_id]).filter((v): v is string => Boolean(v))));
    if (!isGlobal(ctx.level)) {
      const agencies = await agencyByUser(ids);
      list = list.filter((t) => inScope(ctx.level, ctx.agencyId, t.creator_id ? agencies[t.creator_id] : null) || inScope(ctx.level, ctx.agencyId, t.reported_user_id ? agencies[t.reported_user_id] : null));
    }
    setNames(await namesByUser(ids));
    setRows(list);
  }, [ctx]);

  useEffect(() => { void load(); }, [load]);

  const setStatus = async (t: TicketRow, status: TicketStatus) => {
    const { error } = await supabase.from("tickets").update({ status }).eq("id", t.id);
    if (error) { toast.error(`Status neactualizat: ${error.message}`); return; }
    toast.success("Tichet actualizat.");
    setRows((cur) => cur?.map((x) => (x.id === t.id ? { ...x, status } : x)) ?? null);
  };

  if (!rows) return <LoadingSpinner />;
  return (
    <div>
      <div className="mb-4 flex justify-end"><button className={ghostBtn} onClick={() => void load()}><RefreshCw className="h-3 w-3" /> Reîmprospătează</button></div>
      {!rows.length ? <EmptyState icon={Ticket} title="Niciun tichet" description="Nu există tichete în aria ta de acces." /> : (
        <div className="grid gap-3">
          {rows.map((t) => (
            <div key={t.id} className={`${card} p-4`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-serif text-white">{t.title || (t.ticket_type === "player_report" ? "Raportare student" : "Problemă")}</p>
                  <p className="text-xs text-white/40">
                    {t.creator_id ? names[t.creator_id] ?? "—" : "—"}
                    {t.reported_user_id && <> → <span className="text-[#C6A357]">{names[t.reported_user_id] ?? "—"}</span></>}
                    {" · "}{new Date(t.created_at).toLocaleString("ro-RO")}
                  </p>
                </div>
                <span className={`rounded-sm border px-2.5 py-1 font-serif text-[10px] uppercase tracking-[0.18em] ${TICKET_STATUS_CLASS[t.status]}`}>{TICKET_STATUS_LABEL[t.status]}</span>
              </div>
              {t.description && <p className="mt-3 whitespace-pre-wrap text-sm text-white/70">{t.description}</p>}
              <div className="mt-4 flex flex-wrap gap-2">
                {t.status === "nedeschis" && <button className={ghostBtn} onClick={() => setStatus(t, "deschis")}>Preia</button>}
                {t.status !== "rezolvat" && <button className={goldBtn} onClick={() => setStatus(t, "rezolvat")}><Check className="h-3 w-3" /> Închide · rezolvat</button>}
                {t.status !== "respins" && <button className={ghostBtn} onClick={() => setStatus(t, "respins")}><X className="h-3 w-3" /> Respinge</button>}
                {canAddDosar(ctx.level) && t.reported_user_id && (
                  <button className={ghostBtn} onClick={() => setDosarFor(t)}><FileWarning className="h-3 w-3" /> Adaugă la Dosar</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      {dosarFor && canAddDosar(ctx.level) && (
        <DosarModal ticket={dosarFor} studentName={names[dosarFor.reported_user_id ?? ""] ?? "student"} creatorId={ctx.userId} onClose={() => setDosarFor(null)} onDone={() => { setDosarFor(null); void load(); }} />
      )}
    </div>
  );
}

function DosarModal({ ticket, studentName, creatorId, onClose, onDone }: { ticket: TicketRow; studentName: string; creatorId: string; onClose: () => void; onDone: () => void }) {
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) { toast.error("Descrie sancțiunea."); return; }
    setSaving(true);
    // Dosar entries live in the existing tickets table (no second reporting system).
    const { error } = await supabase.from("tickets").insert({
      creator_id: creatorId,
      ticket_type: "dosar_sanction",
      status: "rezolvat",
      reported_user_id: ticket.reported_user_id,
      category: "Dosar",
      title: `Sancțiune: ${studentName}`,
      description: `${text.trim()}\n\n(Legat de tichetul ${ticket.id})`,
    });
    setSaving(false);
    if (error) { toast.error(`Sancțiunea nu a putut fi salvată: ${error.message}`); return; }
    toast.success("Sancțiune adăugată la dosar.");
    onDone();
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-md border border-[#C6A357]/30 bg-[#0B1521] p-6">
        <h3 className="font-serif text-xl text-[#C6A357]">Dosar · {studentName}</h3>
        <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Sancțiunea aplicată și motivul" className="mt-5 min-h-28 w-full rounded-sm border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white outline-none focus:border-[#C6A357]" />
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" className={ghostBtn} onClick={onClose}>Anulează</button>
          <button type="submit" className={goldBtn} disabled={saving}>Salvează</button>
        </div>
      </form>
    </div>
  );
}

