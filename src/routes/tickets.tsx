import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Plus, Ticket as TicketIcon, Upload, X } from "lucide-react";
import { toast } from "@/lib/toast";

import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/tickets")({
  component: TicketsPage,
  head: () => ({
    meta: [
      { title: "Tichete — Horizons Arena" },
      {
        name: "description",
        content: "Trimite tichete de suport sau raportează jucători în Horizons Arena.",
      },
      { property: "og:title", content: "Tichete — Horizons Arena" },
      {
        property: "og:description",
        content: "Trimite tichete de suport sau raportează jucători în Horizons Arena.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

export type TicketStatus = "nedeschis" | "deschis" | "rezolvat" | "respins";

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

const STATUS_LABEL: Record<TicketStatus, string> = {
  nedeschis: "Nedeschis",
  deschis: "În lucru",
  rezolvat: "Rezolvat",
  respins: "Respins",
};

export const STATUS_CLASS: Record<TicketStatus, string> = {
  nedeschis: "border-[#e57373]/50 bg-[#e57373]/10 text-[#e57373]",
  deschis: "border-yellow-400/50 bg-yellow-400/10 text-yellow-300",
  rezolvat: "border-emerald-400/50 bg-emerald-400/10 text-emerald-300",
  respins: "border-white/20 bg-white/5 text-white/60",
};

export function StatusBadge({ status }: { status: TicketStatus }) {
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-1 font-serif text-[10px] uppercase tracking-[0.2em] ${
        STATUS_CLASS[status] ?? STATUS_CLASS.nedeschis
      }`}
    >
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}

const BUG_CATEGORIES = ["Magazin", "Ruletă", "Autentificare", "Altele"];
const REPORT_REASONS = ["Limbaj abuziv", "Trișare / Exploit", "Spam", "Comportament toxic", "Altele"];

function TicketsPage() {
  const { session, loading: authLoading } = useAuth();
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);

  const uid = session?.user?.id ?? null;

  const fetchTickets = useCallback(async () => {
    if (!uid) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("tickets")
      .select("*")
      .eq("creator_id", uid)
      .order("created_at", { ascending: false });
    if (error) {
      console.error("tickets fetch error", error);
      toast.error(`Nu s-au putut încărca tichetele: ${error.message}`);
    }
    setTickets((data as TicketRow[] | null) ?? []);
    setLoading(false);
  }, [uid]);

  useEffect(() => {
    if (!authLoading) void fetchTickets();
  }, [authLoading, fetchTickets]);

  if (!authLoading && !session) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-20 text-center text-white/70">
        <h1 className="font-serif text-3xl text-white">Tichete</h1>
        <p className="mt-3 text-sm">Autentifică-te pentru a trimite și vedea tichetele tale.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-12 text-white">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-serif text-[10px] uppercase tracking-[0.4em] text-gold">Suport Arena</p>
          <h1 className="mt-2 font-serif text-4xl">Tichetele mele</h1>
          <p className="mt-2 text-sm text-white/60">
            Raportează probleme din ecosistem sau semnalează un jucător.
          </p>
        </div>
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-sm border border-gold/60 bg-gold/10 px-5 py-3 font-serif text-xs uppercase tracking-[0.25em] text-gold transition-colors hover:bg-gold hover:text-midnight"
        >
          <Plus className="h-4 w-4" />
          Crează Tichet
        </button>
      </div>

      <div className="mt-10 rounded-xl border border-white/10 bg-white/5 p-2">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-white/50">
            <Loader2 className="h-4 w-4 animate-spin" /> Se încarcă…
          </div>
        ) : tickets.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-16 text-white/50">
            <TicketIcon className="h-6 w-6 text-gold/60" />
            <p className="text-sm">Nu ai trimis niciun tichet încă.</p>
          </div>
        ) : (
          <ul className="divide-y divide-white/5">
            {tickets.map((t) => (
              <li key={t.id} className="flex flex-col gap-2 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate font-serif text-base text-white">
                    {t.title || (t.ticket_type === "player_report" ? "Raportare jucător" : "Tichet")}
                  </p>
                  <p className="mt-0.5 text-xs text-white/50">
                    {t.category ? `${t.category} • ` : ""}
                    {new Date(t.created_at).toLocaleString("ro-RO")}
                  </p>
                </div>
                <StatusBadge status={t.status} />
              </li>
            ))}
          </ul>
        )}
      </div>

      {open && (
        <CreateTicketModal
          onClose={() => setOpen(false)}
          onCreated={() => {
            setOpen(false);
            void fetchTickets();
          }}
        />
      )}
    </main>
  );
}

type ProfileHit = { user_id: string; username: string | null; horizon_id: number | null };

function CreateTicketModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const { session } = useAuth();
  const [tab, setTab] = useState<"bug" | "player">("bug");
  const [submitting, setSubmitting] = useState(false);

  // bug fields
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(BUG_CATEGORIES[0]);
  const [bugDesc, setBugDesc] = useState("");
  const [bugFile, setBugFile] = useState<File | null>(null);

  // player report fields
  const [search, setSearch] = useState("");
  const [hits, setHits] = useState<ProfileHit[]>([]);
  const [selected, setSelected] = useState<ProfileHit | null>(null);
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [reportDesc, setReportDesc] = useState("");
  const [reportFile, setReportFile] = useState<File | null>(null);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (selected || search.trim().length < 2) {
      setHits([]);
      return;
    }
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(async () => {
      const term = search.trim();
      const numeric = /^\d+$/.test(term);
      const filter = numeric
        ? `username.ilike.%${term}%,horizon_id.eq.${term}`
        : `username.ilike.%${term}%`;
      const { data, error } = await supabase
        .from("profiles")
        .select("user_id, username, horizon_id")
        .or(filter)
        .limit(8);
      if (error) {
        console.error("profile search error", error);
        return;
      }
      setHits((data as ProfileHit[] | null) ?? []);
    }, 250);
    return () => {
      if (searchTimer.current) clearTimeout(searchTimer.current);
    };
  }, [search, selected]);

  const uploadEvidence = async (file: File | null) => {
    if (!file) return null;
    const ext = file.name.split(".").pop() ?? "bin";
    const path = `${session!.user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const { error } = await supabase.storage.from("tickets_evidence").upload(path, file, {
      cacheControl: "3600",
      upsert: false,
    });
    if (error) throw new Error(`Încărcarea dovezii a eșuat: ${error.message}`);
    return path;
  };

  const submit = async () => {
    if (!session?.user) return;
    if (tab === "bug" && (!title.trim() || !bugDesc.trim())) {
      toast.error("Completează titlul și descrierea.");
      return;
    }
    if (tab === "player" && (!selected || !reportDesc.trim())) {
      toast.error("Selectează jucătorul și scrie o descriere.");
      return;
    }
    setSubmitting(true);
    try {
      // STRICT SEQUENCE: upload evidence first, then insert the ticket row.
      const evidencePath = await uploadEvidence(tab === "bug" ? bugFile : reportFile);

      const payload: {
        creator_id: string;
        ticket_type: string;
        status: string;
        category: string;
        title: string;
        description: string;
        evidence_path: string | null;
        reported_user_id: string | null;
      } =
        tab === "bug"
          ? {
              creator_id: session.user.id,
              ticket_type: "bug",
              status: "nedeschis",
              category,
              title: title.trim(),
              description: bugDesc.trim(),
              evidence_path: evidencePath,
              reported_user_id: null,
            }
          : {
              creator_id: session.user.id,
              ticket_type: "player_report",
              status: "nedeschis",
              category: reason,
              title: `Raportare: ${selected!.username ?? selected!.horizon_id ?? "jucător"}`,
              description: reportDesc.trim(),
              evidence_path: evidencePath,
              reported_user_id: selected!.user_id,
            };

      const { error } = await supabase.from("tickets").insert(payload);
      if (error) throw new Error(error.message);
      toast.success("Tichetul a fost trimis.");
      onCreated();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Eroare necunoscută";
      console.error("ticket submit error", e);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm">
      <div className="mt-10 w-full max-w-2xl rounded-xl border border-gold/25 bg-midnight-deep shadow-2xl">
        <div className="flex items-start justify-between border-b border-white/10 px-6 py-5">
          <div>
            <h2 className="font-serif text-2xl text-gold">Crează Tichet</h2>
            <p className="mt-1 text-xs text-white/50">
              Descrie problema cât mai clar și atașează dovezi dacă este posibil.
            </p>
          </div>
          <button onClick={onClose} className="rounded-sm p-1 text-white/50 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex border-b border-white/10 px-6">
          {(
            [
              ["bug", "Raportare Problemă"],
              ["player", "Raportare Jucător"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`-mb-px border-b-2 px-4 py-3 font-serif text-[11px] uppercase tracking-[0.2em] transition-colors ${
                tab === key ? "border-gold text-gold" : "border-transparent text-white/60 hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="space-y-4 px-6 py-6">
          {tab === "bug" ? (
            <>
              <Field label="Titlu">
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={120}
                  className={inputCls}
                  placeholder="Descriere scurtă a problemei"
                />
              </Field>
              <Field label="Categorie">
                <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls}>
                  {BUG_CATEGORIES.map((c) => (
                    <option key={c} value={c} className="bg-midnight-deep">
                      {c}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Descriere">
                <textarea
                  value={bugDesc}
                  onChange={(e) => setBugDesc(e.target.value)}
                  maxLength={2000}
                  rows={5}
                  className={inputCls}
                  placeholder="Ce s-a întâmplat? Cum putem reproduce problema?"
                />
              </Field>
              <FileField file={bugFile} onChange={setBugFile} />
            </>
          ) : (
            <>
              <Field label="Jucător raportat">
                {selected ? (
                  <div className="flex items-center justify-between rounded-md border border-gold/40 bg-gold/5 px-4 py-3">
                    <div>
                      <p className="font-serif text-sm text-white">{selected.username ?? "—"}</p>
                      <p className="text-xs text-gold/80">Horizon ID: {selected.horizon_id ?? "—"}</p>
                    </div>
                    <button
                      onClick={() => {
                        setSelected(null);
                        setSearch("");
                      }}
                      className="text-xs uppercase tracking-widest text-white/50 hover:text-white"
                    >
                      Schimbă
                    </button>
                  </div>
                ) : (
                  <div className="relative">
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className={inputCls}
                      placeholder="Caută după username sau Horizon ID"
                    />
                    {hits.length > 0 && (
                      <ul className="absolute z-10 mt-1 max-h-56 w-full overflow-y-auto rounded-md border border-white/10 bg-midnight-deep shadow-xl">
                        {hits.map((h) => (
                          <li key={h.user_id}>
                            <button
                              onClick={() => {
                                setSelected(h);
                                setHits([]);
                              }}
                              className="flex w-full items-center justify-between px-4 py-2.5 text-left hover:bg-white/5"
                            >
                              <span className="text-sm text-white">{h.username ?? "—"}</span>
                              <span className="text-xs text-gold/80">#{h.horizon_id ?? "—"}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </Field>
              <Field label="Motiv">
                <select value={reason} onChange={(e) => setReason(e.target.value)} className={inputCls}>
                  {REPORT_REASONS.map((r) => (
                    <option key={r} value={r} className="bg-midnight-deep">
                      {r}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Descriere">
                <textarea
                  value={reportDesc}
                  onChange={(e) => setReportDesc(e.target.value)}
                  maxLength={2000}
                  rows={5}
                  className={inputCls}
                  placeholder="Detaliază incidentul."
                />
              </Field>
              <FileField file={reportFile} onChange={setReportFile} />
            </>
          )}
        </div>

        <div className="flex justify-end gap-3 border-t border-white/10 px-6 py-4">
          <button
            onClick={onClose}
            className="rounded-sm border border-white/15 px-5 py-2.5 font-serif text-xs uppercase tracking-[0.2em] text-white/70 hover:text-white"
          >
            Anulează
          </button>
          <button
            onClick={submit}
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-sm border border-gold/60 bg-gold/10 px-6 py-2.5 font-serif text-xs uppercase tracking-[0.2em] text-gold hover:bg-gold hover:text-midnight disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Trimite
          </button>
        </div>
      </div>
    </div>
  );
}

const inputCls =
  "w-full rounded-md border border-white/10 bg-midnight/60 px-4 py-3 text-sm text-white placeholder:text-white/40 focus:border-gold focus:outline-none";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-serif text-[10px] uppercase tracking-[0.25em] text-gold/80">{label}</span>
      {children}
    </label>
  );
}

function FileField({ file, onChange }: { file: File | null; onChange: (f: File | null) => void }) {
  return (
    <Field label="Dovadă (imagine / video)">
      <div className="flex items-center gap-3 rounded-md border border-dashed border-white/15 bg-midnight/40 px-4 py-3">
        <Upload className="h-4 w-4 text-gold/70" />
        <input
          type="file"
          accept="image/*,video/*"
          onChange={(e) => onChange(e.target.files?.[0] ?? null)}
          className="w-full text-xs text-white/60 file:mr-3 file:rounded-sm file:border file:border-gold/40 file:bg-transparent file:px-3 file:py-1.5 file:font-serif file:text-[10px] file:uppercase file:tracking-widest file:text-gold"
        />
      </div>
      {file && <p className="mt-1 text-[11px] text-white/50">{file.name}</p>}
    </Field>
  );
}
