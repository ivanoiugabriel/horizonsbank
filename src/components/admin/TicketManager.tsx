import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { supabase } from "@/lib/supabase";
import { toast } from "@/lib/toast";
import { TICKET_STATUS_CLASS, TICKET_STATUS_LABEL, type TicketRow, type TicketStatus } from "@/lib/tickets";

const STATUS_OPTIONS: TicketStatus[] = ["nedeschis", "deschis", "rezolvat", "respins"];
const FILTER_CLASS: Record<TicketStatus, string> = {
  nedeschis: "border-border text-destructive hover:bg-muted",
  deschis: "border-border text-primary hover:bg-accent-badge",
  rezolvat: "border-border text-primary hover:bg-accent-badge",
  respins: "border-border text-foreground hover:bg-card",
};

type MiniProfile = { user_id: string; username: string | null; full_name: string | null; horizon_id: number | null; email: string | null };

export function TicketManager({ embedded = false }: { embedded?: boolean }) {
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [profiles, setProfiles] = useState<Record<string, MiniProfile>>({});
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState<TicketRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState<TicketStatus | null>(null);

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from("tickets").select("*").order("created_at", { ascending: false });
    if (error) {
      console.error("admin tickets error", error);
      toast.error(`Nu s-au putut încărca tichetele: ${error.message}`);
      setLoading(false);
      return;
    }
    const rows = (data as TicketRow[] | null) ?? [];
    setTickets(rows);
    const ids = Array.from(new Set(rows.flatMap((row) => [row.creator_id, row.reported_user_id]).filter((value): value is string => Boolean(value))));
    if (ids.length) {
      const { data: profileRows, error: profileError } = await supabase.from("profiles").select("user_id, username, full_name, horizon_id, email").in("user_id", ids);
      if (profileError) console.error("ticket profiles error", profileError);
      const map: Record<string, MiniProfile> = {};
      ((profileRows as MiniProfile[] | null) ?? []).forEach((profile) => { map[profile.user_id] = profile; });
      setProfiles(map);
    } else setProfiles({});
    setLoading(false);
  }, []);

  useEffect(() => { void fetchTickets(); }, [fetchTickets]);

  const counts = useMemo(() => Object.fromEntries(STATUS_OPTIONS.map((status) => [status, tickets.filter((ticket) => ticket.status === status).length])) as Record<TicketStatus, number>, [tickets]);
  const visibleTickets = filter ? tickets.filter((ticket) => ticket.status === filter) : tickets;
  const label = (id: string | null) => {
    if (!id) return "—";
    const profile = profiles[id];
    return profile?.username || profile?.full_name || profile?.email || id.slice(0, 8);
  };
  const evidenceUrl = (path: string | null) => path ? supabase.storage.from("tickets_evidence").getPublicUrl(path).data.publicUrl : null;

  const changeStatus = async (ticket: TicketRow, status: TicketStatus) => {
    setSaving(true);
    const { error } = await supabase.from("tickets").update({ status }).eq("id", ticket.id);
    setSaving(false);
    if (error) { toast.error(`Statusul nu a putut fi actualizat: ${error.message}`); return; }
    toast.success("Statusul tichetului a fost actualizat.");
    setTickets((current) => current.map((item) => item.id === ticket.id ? { ...item, status } : item));
    setActive((current) => current?.id === ticket.id ? { ...current, status } : current);
  };

  const url = active ? evidenceUrl(active.evidence_path) : null;
  const isVideo = Boolean(url && /\.(mp4|webm|mov|ogg)$/i.test(url));

  return (
    <section className={embedded ? "pt-8" : "mt-8"}>
      <div className="flex flex-col gap-5 border-b border-border pb-5 xl:flex-row xl:items-end xl:justify-between">
        <div className="flex items-center gap-3"><ShieldCheck className="h-6 w-6 text-primary" /><div><p className="text-[10px] uppercase tracking-[0.25em] text-primary">Administrare</p><h2 className="font-serif mt-1  text-2xl text-foreground">Management Tichete</h2></div></div>
        <div className="flex flex-wrap gap-2">
          {STATUS_OPTIONS.map((status) => <Button key={status} variant="outline" onClick={() => setFilter((current) => current === status ? null : status)} className={`h-9 rounded-sm bg-transparent px-3 font-sans text-[10px] uppercase tracking-[0.14em] shadow-none ${FILTER_CLASS[status]} ${filter === status ? "bg-card ring-1 ring-current" : ""}`}>{TICKET_STATUS_LABEL[status]} - {counts[status]}</Button>)}
          <Button variant="outline" size="icon" onClick={fetchTickets} disabled={loading} className="rounded-sm border-border bg-transparent text-muted-foreground hover:border-border hover:bg-card hover:text-primary" aria-label="Reîmprospătează tichetele"><RefreshCw className={loading ? "animate-spin" : ""} /></Button>
        </div>
      </div>

      <div className="mt-6 overflow-x-auto border border-border">
        {loading ? <div className="flex items-center justify-center gap-2 py-16 text-sm text-text-tertiary"><Loader2 className="h-4 w-4 animate-spin" /> Se încarcă…</div> : visibleTickets.length === 0 ? <p className="py-16 text-center text-sm text-text-tertiary">Nu există tichete pentru filtrul selectat.</p> : <table className="w-full min-w-[720px] text-left"><thead><tr className="border-b border-border bg-card text-[10px] uppercase tracking-[0.2em] text-primary"><th className="px-5 py-4 font-semibold">Creator</th><th className="px-5 py-4 font-semibold">Tip</th><th className="px-5 py-4 font-semibold">Dată</th><th className="px-5 py-4 font-semibold">Status</th></tr></thead><tbody className="divide-y divide-white/10">{visibleTickets.map((ticket) => <tr key={ticket.id} onClick={() => setActive(ticket)} className="cursor-pointer bg-card transition-colors hover:bg-card"><td className="px-5 py-4 text-sm text-foreground">{label(ticket.creator_id)}</td><td className="px-5 py-4 text-sm text-muted-foreground">{ticket.ticket_type === "player_report" ? "Raportare student" : "Problemă"}</td><td className="px-5 py-4 text-xs text-text-tertiary">{new Date(ticket.created_at).toLocaleString("ro-RO")}</td><td className="px-5 py-4"><span className={`inline-flex rounded-sm border px-2.5 py-1 font-sans text-[10px] uppercase tracking-[0.18em] ${TICKET_STATUS_CLASS[ticket.status]}`}>{TICKET_STATUS_LABEL[ticket.status]}</span></td></tr>)}</tbody></table>}
      </div>

      <Sheet open={Boolean(active)} onOpenChange={(open) => { if (!open) setActive(null); }}>
        <SheetContent side="right" className="w-full overflow-y-auto border-l border-border bg-surface-bar text-foreground sm:max-w-lg">
          {active && <><SheetHeader><SheetTitle className="font-serif text-2xl text-primary">{active.title || "Tichet"}</SheetTitle><SheetDescription className="text-text-tertiary">{new Date(active.created_at).toLocaleString("ro-RO")} · {active.category ?? "Fără categorie"}</SheetDescription></SheetHeader><div className="space-y-4 px-4 pb-8"><InfoBlock label="Creator"><p className="text-sm text-foreground">{label(active.creator_id)}</p></InfoBlock>{active.reported_user_id && <InfoBlock label="Student raportat"><p className="text-sm text-foreground">{label(active.reported_user_id)}</p><p className="mt-1 text-xs text-primary">Horizon ID: {profiles[active.reported_user_id]?.horizon_id ?? "—"}</p></InfoBlock>}<InfoBlock label="Descriere"><p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{active.description || "—"}</p></InfoBlock>{url && <InfoBlock label="Dovadă"><div className="mt-2 overflow-hidden border border-border">{isVideo ? <video src={url} controls className="w-full" /> : <img src={url} alt="Dovadă atașată tichetului" className="w-full" loading="lazy" />}</div><a href={url} target="_blank" rel="noreferrer" className="mt-3 inline-block text-[10px] uppercase tracking-widest text-primary hover:text-primary">Deschide fișierul</a></InfoBlock>}<InfoBlock label="Status"><select value={active.status} disabled={saving} onChange={(event) => void changeStatus(active, event.target.value as TicketStatus)} className="mt-2 w-full rounded-sm border border-border bg-card p-3 font-sans text-xs uppercase tracking-[0.18em] text-primary outline-none focus:border-primary disabled:opacity-50">{STATUS_OPTIONS.map((status) => <option key={status} value={status} className="bg-surface-bar text-foreground">{TICKET_STATUS_LABEL[status]}</option>)}</select></InfoBlock></div></>}
        </SheetContent>
      </Sheet>
    </section>
  );
}

function InfoBlock({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="rounded-md border border-border bg-card p-4"><p className="mb-2 text-[10px] uppercase tracking-[0.22em] text-primary">{label}</p>{children}</div>;
}
