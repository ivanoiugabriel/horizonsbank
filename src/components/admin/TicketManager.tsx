import { useCallback, useEffect, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { toast } from "@/lib/toast";

import { supabase } from "@/lib/supabase";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { StatusBadge, type TicketStatus } from "@/routes/tickets";

const STATUS_OPTIONS: TicketStatus[] = ["nedeschis", "deschis", "rezolvat", "respins"];

type TicketRow = {
  id: string;
  creator_id: string;
  ticket_type: string;
  status: TicketStatus;
  reported_user_id: string | null;
  category: string | null;
  title: string | null;
  description: string | null;
  evidence_path: string | null;
  created_at: string;
};

type MiniProfile = { user_id: string; username: string | null; full_name: string | null; horizon_id: number | null; email: string | null };

export function TicketManager() {
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [profiles, setProfiles] = useState<Record<string, MiniProfile>>({});
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState<TicketRow | null>(null);
  const [saving, setSaving] = useState(false);

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("tickets")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      console.error("admin tickets error", error);
      toast.error(`Nu s-au putut încărca tichetele: ${error.message}`);
      setLoading(false);
      return;
    }
    const rows = (data as TicketRow[] | null) ?? [];
    setTickets(rows);

    const ids = Array.from(
      new Set(rows.flatMap((r) => [r.creator_id, r.reported_user_id]).filter((v): v is string => Boolean(v))),
    );
    if (ids.length) {
      const { data: profs } = await supabase
        .from("profiles")
        .select("user_id, username, full_name, horizon_id, email")
        .in("user_id", ids);
      const map: Record<string, MiniProfile> = {};
      ((profs as MiniProfile[] | null) ?? []).forEach((p) => (map[p.user_id] = p));
      setProfiles(map);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void fetchTickets();
  }, [fetchTickets]);

  const label = (id: string | null) => {
    if (!id) return "—";
    const p = profiles[id];
    if (!p) return id.slice(0, 8);
    return p.username || p.full_name || p.email || id.slice(0, 8);
  };

  const evidenceUrl = (path: string | null) =>
    path ? supabase.storage.from("tickets_evidence").getPublicUrl(path).data.publicUrl : null;

  const changeStatus = async (ticket: TicketRow, status: TicketStatus) => {
    setSaving(true);
    const { error } = await supabase.from("tickets").update({ status }).eq("id", ticket.id);
    setSaving(false);
    if (error) {
      toast.error(`Actualizare eșuată: ${error.message}`);
      return;
    }
    toast.success("Status actualizat.");
    setTickets((prev) => prev.map((t) => (t.id === ticket.id ? { ...t, status } : t)));
    setActive((prev) => (prev && prev.id === ticket.id ? { ...prev, status } : prev));
  };

  const url = active ? evidenceUrl(active.evidence_path) : null;
  const isVideo = !!url && /\.(mp4|webm|mov|ogg)$/i.test(url);

  return (
    <div className="mt-8">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-xl text-white">
          Tichete <span className="text-gold">({tickets.length})</span>
        </h2>
        <button
          onClick={fetchTickets}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-md border border-white/10 bg-midnight/60 px-4 py-2 font-serif text-[11px] uppercase tracking-[0.2em] text-white/80 hover:border-gold/50 hover:text-gold disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Reîmprospătează
        </button>
      </div>

      <div className="mt-5 overflow-hidden rounded-xl border border-white/10 bg-white/5">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-white/50">
            <Loader2 className="h-4 w-4 animate-spin" /> Se încarcă…
          </div>
        ) : tickets.length === 0 ? (
          <p className="py-16 text-center text-sm text-white/50">Niciun tichet înregistrat.</p>
        ) : (
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-white/10 font-serif text-[10px] uppercase tracking-[0.2em] text-white/50">
                <th className="px-4 py-3">Creator</th>
                <th className="px-4 py-3">Tip</th>
                <th className="px-4 py-3">Dată</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {tickets.map((t) => (
                <tr
                  key={t.id}
                  onClick={() => setActive(t)}
                  className="cursor-pointer transition-colors hover:bg-white/5"
                >
                  <td className="px-4 py-3 text-sm text-white">{label(t.creator_id)}</td>
                  <td className="px-4 py-3 text-sm text-white/70">
                    {t.ticket_type === "player_report" ? "Raportare jucător" : "Problemă"}
                  </td>
                  <td className="px-4 py-3 text-xs text-white/50">
                    {new Date(t.created_at).toLocaleString("ro-RO")}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={t.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Sheet open={!!active} onOpenChange={(o) => !o && setActive(null)}>
        <SheetContent side="right" className="w-full overflow-y-auto border-l border-gold/20 bg-midnight-deep text-white sm:max-w-lg">
          {active && (
            <>
              <SheetHeader>
                <SheetTitle className="font-serif text-2xl text-gold">
                  {active.title || "Tichet"}
                </SheetTitle>
                <SheetDescription className="text-white/50">
                  {new Date(active.created_at).toLocaleString("ro-RO")} • {active.category ?? "—"}
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-5 px-4 pb-8">
                <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <p className="font-serif text-[10px] uppercase tracking-[0.25em] text-gold/80">Creator</p>
                  <p className="mt-1 text-sm text-white">{label(active.creator_id)}</p>
                </div>

                {active.reported_user_id && (
                  <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                    <p className="font-serif text-[10px] uppercase tracking-[0.25em] text-gold/80">
                      Jucător raportat
                    </p>
                    <p className="mt-1 text-sm text-white">{label(active.reported_user_id)}</p>
                    <p className="text-xs text-gold/80">
                      Horizon ID: {profiles[active.reported_user_id]?.horizon_id ?? "—"}
                    </p>
                  </div>
                )}

                <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <p className="font-serif text-[10px] uppercase tracking-[0.25em] text-gold/80">Descriere</p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-white/85">
                    {active.description || "—"}
                  </p>
                </div>

                {url && (
                  <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                    <p className="font-serif text-[10px] uppercase tracking-[0.25em] text-gold/80">Dovadă</p>
                    <div className="mt-3 overflow-hidden rounded-lg border border-white/10">
                      {isVideo ? (
                        <video src={url} controls className="w-full" />
                      ) : (
                        <img src={url} alt="Dovadă tichet" className="w-full" loading="lazy" />
                      )}
                    </div>
                    <a
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-block text-xs uppercase tracking-widest text-gold/80 hover:text-gold"
                    >
                      Deschide fișierul
                    </a>
                  </div>
                )}

                <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <p className="font-serif text-[10px] uppercase tracking-[0.25em] text-gold/80">Status</p>
                  <select
                    value={active.status}
                    disabled={saving}
                    onChange={(e) => changeStatus(active, e.target.value as TicketStatus)}
                    className="mt-2 w-full rounded-md border border-gold/40 bg-midnight px-3 py-2.5 font-serif text-xs uppercase tracking-[0.2em] text-gold focus:border-gold focus:outline-none disabled:opacity-50"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s} className="bg-midnight-deep text-white">
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
